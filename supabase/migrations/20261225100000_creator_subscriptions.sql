-- FRAMESETU: the creator subscription (Rs 999 a month) and the rule that decides who is on the website.
--
--   * Registration is free. A creator pays only after the team has approved their page.
--   * A creator is public only when BOTH are true: the team approved the page (creators.status = 'approved') and
--     a paid subscription period covers right now. When the period ends the creator drops off the website by
--     itself, with no job to run, because the public views check the time on every read.
--   * Every payment attempt is a row in subscription_payments; a paid one adds a row to creator_subscriptions
--     (the period it buys). Renewing before the end adds the new month after the old end, so nothing is lost.
--   * Only the server (service role) can record a payment. The creator and the team can read, nobody can write
--     through the public API, so a subscription cannot be given to yourself from a browser.
--   * Placeholder (demo) creators count as subscribed everywhere except production, where they cannot exist.

create sequence public.subscription_receipt_seq;

create table public.subscription_payments (
  id                   uuid primary key default gen_random_uuid(),
  creator_id           uuid not null references public.creators (id) on delete cascade,
  receipt_no           text unique,
  amount_minor         bigint not null check (amount_minor > 0),
  currency             char(3) not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  months               smallint not null default 1 check (months between 1 and 12),
  provider             text not null check (provider in ('razorpay', 'test', 'manual')),
  provider_order_id    text,
  provider_payment_id  text,
  status               text not null default 'created' check (status in ('created', 'paid', 'failed', 'refunded')),
  note                 text check (length(note) <= 500),
  created_at           timestamptz not null default now(),
  paid_at              timestamptz,
  check (status <> 'paid' or (paid_at is not null and receipt_no is not null)),
  unique (provider, provider_payment_id)
);
create index subscription_payments_creator_idx on public.subscription_payments (creator_id, created_at desc);

create table public.creator_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references public.creators (id) on delete cascade,
  payment_id  uuid not null unique references public.subscription_payments (id) on delete restrict,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index creator_subscriptions_creator_idx on public.creator_subscriptions (creator_id, ends_at desc);

alter table public.subscription_payments enable row level security;
alter table public.creator_subscriptions enable row level security;
grant select on public.subscription_payments, public.creator_subscriptions to authenticated;

create policy subscription_payments_read on public.subscription_payments for select to authenticated
  using (public.owns_creator(creator_id) or public.is_admin());
create policy creator_subscriptions_read on public.creator_subscriptions for select to authenticated
  using (public.owns_creator(creator_id) or public.is_admin());

-- Is a paid period covering this moment? (Runs with the owner's rights so the public views can ask it.)
create function public.has_active_subscription(p_creator uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.creator_subscriptions s
    where s.creator_id = p_creator and s.starts_at <= now() and s.ends_at > now()
  );
$$;
grant execute on function public.has_active_subscription(uuid) to anon, authenticated;

-- Records a payment as paid and adds the period it buys. Safe to call twice for the same payment (a customer
-- who refreshes, or a webhook arriving after the browser's own confirmation): the second call changes nothing.
create function public.record_subscription_payment(p_payment uuid, p_provider_payment_id text)
returns timestamptz
language plpgsql security definer set search_path = ''
as $$
declare
  pay public.subscription_payments%rowtype;
  from_at timestamptz;
  until_at timestamptz;
begin
  select * into pay from public.subscription_payments where id = p_payment for update;
  if not found then raise exception 'unknown payment %', p_payment; end if;

  if pay.status = 'paid' then
    select s.ends_at into until_at from public.creator_subscriptions s where s.payment_id = pay.id;
    return until_at;
  end if;
  if pay.status <> 'created' then raise exception 'payment % is %, not open', p_payment, pay.status; end if;

  -- A renewal starts where the current period ends, a first payment starts now.
  select greatest(now(), coalesce(max(s.ends_at), now())) into from_at
  from public.creator_subscriptions s where s.creator_id = pay.creator_id;
  until_at := from_at + make_interval(months => pay.months);

  update public.subscription_payments
     set status = 'paid', paid_at = now(), provider_payment_id = p_provider_payment_id,
         receipt_no = 'FS-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-' || lpad(nextval('public.subscription_receipt_seq')::text, 6, '0')
   where id = pay.id;
  insert into public.creator_subscriptions (creator_id, payment_id, starts_at, ends_at)
  values (pay.creator_id, pay.id, from_at, until_at);
  return until_at;
end;
$$;
revoke all on function public.record_subscription_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.record_subscription_payment(uuid, text) to service_role;

-- The business logo or profile photo: one small picture, shown on the creator's page and card.
alter table public.creators add column logo_path text check (logo_path is null or logo_path ~ '^logos/[A-Za-z0-9_.-]+\.webp$');
comment on column public.creators.logo_path is 'Path inside the public portfolio bucket. The server writes it after resizing the upload.';

-- The public door: approved by the team AND paid up. (Columns are only ever appended to a view.)
create or replace view public.public_creators with (security_barrier = true) as
select
  c.id,
  c.slug,
  c.type,
  c.business_name,
  c.tagline,
  c.about,
  c.lang,
  c.verification_level,
  c.verified_at,
  c.experience_years,
  c.languages,
  (c.whatsapp_consent_at is not null) as accepts_whatsapp,
  c.is_demo,
  c.approved_at,
  c.public_details,
  c.logo_path
from public.creators c
where c.status = 'approved'
  and (not c.is_demo or public.app_env() <> 'production')
  and (c.is_demo or public.has_active_subscription(c.id));

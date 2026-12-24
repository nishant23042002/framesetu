-- FRAMESETU: creator applications ("Join as a Creator").
--
-- A person who wants to join fills in an application (the first-time setup of the Creator Studio) after signing in
-- with their mobile code. The application is a record of its own: it does not create a public profile. An admin
-- reads it and either approves it, asks for changes, or declines it. Approving creates the creator profile as a
-- plain draft (the existing creators table and rules apply from there: portfolio, rights, submit for approval).
--
-- The whole answer set is kept as JSON in "payload", so the form can grow without a new migration. The few
-- fields a reviewer filters by are real columns. Phone and email are private: never in a public view, and left
-- out of the audit log.

create table public.creator_applications (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles (id) on delete cascade,
  status              text not null default 'submitted'
                        check (status in ('submitted', 'changes_requested', 'approved', 'declined', 'withdrawn')),
  business_name       text not null check (length(btrim(business_name)) between 2 and 120),
  contact_name        text not null check (length(btrim(contact_name)) between 2 and 120),
  crafts              text[] not null
                        check (cardinality(crafts) between 1 and 3 and crafts <@ array['photography', 'videography', 'makeup']),
  contact_phone       text not null check (contact_phone ~ '^\+[1-9][0-9]{6,14}$'),
  contact_email       text check (contact_email = lower(contact_email) and position('@' in contact_email) > 1),
  payload             jsonb not null check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) < 60000),
  rights_declared_at  timestamptz not null,
  decision_note       text check (length(decision_note) <= 1000),
  reviewed_by         uuid references public.profiles (id) on delete set null,
  reviewed_at         timestamptz,
  creator_id          uuid references public.creators (id) on delete set null,
  submitted_at        timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index creator_applications_status_idx on public.creator_applications (status, submitted_at);
-- One open application per person.
create unique index creator_applications_one_open_idx on public.creator_applications (user_id)
  where status in ('submitted', 'changes_requested');
create trigger creator_applications_set_updated_at before update on public.creator_applications
  for each row execute function public.set_updated_at();

comment on column public.creator_applications.contact_phone is 'Private. Never in a public view, never in the audit log.';
comment on column public.creator_applications.payload is 'Private. The full answers from the form. Never in a public view.';

-- An applicant may start an application only as a plain "submitted" one, and may change their own answers only
-- while it is waiting for their changes. Everything about the decision belongs to staff.
create function public.guard_creator_application()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_api_caller() and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.status <> 'submitted'
         or new.decision_note is not null
         or new.reviewed_by is not null
         or new.reviewed_at is not null
         or new.creator_id is not null then
        raise exception 'A new application must start as submitted, with no decision' using errcode = '42501';
      end if;
    else
      if new.id is distinct from old.id
         or new.user_id is distinct from old.user_id
         or new.decision_note is distinct from old.decision_note
         or new.reviewed_by is distinct from old.reviewed_by
         or new.reviewed_at is distinct from old.reviewed_at
         or new.creator_id is distinct from old.creator_id
         or new.submitted_at is distinct from old.submitted_at then
        raise exception 'An applicant cannot change the decision fields' using errcode = '42501';
      end if;
      if new.status is distinct from old.status
         and not (
              (old.status = 'changes_requested' and new.status in ('submitted', 'withdrawn'))
           or (old.status = 'submitted'         and new.status = 'withdrawn')
         ) then
        raise exception 'An applicant cannot move an application from % to %', old.status, new.status using errcode = '23514';
      end if;
      if old.status not in ('submitted', 'changes_requested') then
        raise exception 'A % application can no longer be changed', old.status using errcode = '23514';
      end if;
    end if;
  end if;
  return new;
end;
$$;
create trigger creator_applications_guard before insert or update on public.creator_applications
  for each row execute function public.guard_creator_application();

create trigger audit_creator_applications after insert or update or delete on public.creator_applications
  for each row execute function public.audit_changes('contact_phone', 'contact_email', 'payload');

alter table public.creator_applications enable row level security;
grant select, insert, update on public.creator_applications to authenticated;
create policy creator_applications_select on public.creator_applications for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy creator_applications_insert on public.creator_applications for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy creator_applications_update on public.creator_applications for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

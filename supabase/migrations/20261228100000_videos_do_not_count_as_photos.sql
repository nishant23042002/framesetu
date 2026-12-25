-- A creator can now add video links to their portfolio. The number needed before a page can be sent for approval
-- is a number of photos, so video links are left out of that count. Only the function body changes.

create or replace function public.submit_creator_for_approval()
returns public.creator_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_creator public.creators%rowtype;
  v_profile public.profiles%rowtype;
  v_items integer;
  v_min integer := coalesce((public.app_setting('min_portfolio_items') #>> '{}')::integer, 8);
begin
  if v_uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into v_creator from public.creators where user_id = v_uid for update;
  if not found then
    raise exception 'No creator profile to submit' using errcode = 'P0002';
  end if;
  if v_creator.status not in ('draft', 'rejected') then
    raise exception 'A % profile cannot be submitted', v_creator.status using errcode = '23514';
  end if;
  select * into v_profile from public.profiles where id = v_uid;
  if v_profile.email_verified_at is null
     or (v_profile.phone_verified_at is null and v_creator.phone_confirmed_at is null) then
    raise exception 'Verify your mobile number and your email first' using errcode = '23514';
  end if;
  if v_creator.rights_declared_at is null then
    raise exception 'Accept the rights declaration first' using errcode = '23514';
  end if;
  select count(*) into v_items from public.portfolio_items
   where creator_id = v_creator.id and kind <> 'video' and moderation_status in ('processing', 'pending', 'approved');
  if v_items < v_min then
    raise exception 'Add at least % portfolio items (you have %)', v_min, v_items using errcode = '23514';
  end if;

  update public.creators set status = 'pending', status_reason = null where id = v_creator.id;
  return 'pending';
end;
$$;

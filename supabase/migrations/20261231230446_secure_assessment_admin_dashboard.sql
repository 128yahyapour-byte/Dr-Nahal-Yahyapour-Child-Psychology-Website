create table public.assessment_admins (
  email text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  role text not null check (role in ('intake', 'clinician', 'administrator')),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.assessment_booking_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 60),
  audience_group text not null check (audience_group in ('children', 'adults')),
  channel text not null check (channel in ('whatsapp', 'phone', 'instagram', 'telegram')),
  contact_detail text not null check (length(btrim(contact_detail)) between 1 and 50),
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'closed')),
  consent_version text not null,
  consented_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  constraint assessment_booking_expiry_after_creation check (expires_at > created_at)
);
create index assessment_booking_requests_created_idx
  on public.assessment_booking_requests (created_at desc);
create index assessment_booking_requests_expiry_idx
  on public.assessment_booking_requests (expires_at);

create table public.assessment_case_notes (
  id uuid primary key default gen_random_uuid(),
  assessment_session_id uuid not null references public.assessment_sessions(id) on delete cascade,
  note_text text not null check (length(btrim(note_text)) between 1 and 6000),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
create index assessment_case_notes_session_idx
  on public.assessment_case_notes (assessment_session_id, created_at desc);

create table public.assessment_access_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_role text check (actor_role is null or actor_role in ('intake', 'clinician', 'administrator')),
  action text not null check (length(action) between 1 and 80),
  target_type text check (target_type is null or length(target_type) <= 40),
  target_id text check (target_id is null or length(target_id) <= 100),
  outcome text not null check (outcome in ('allowed', 'denied')),
  created_at timestamptz not null default now()
);
create index assessment_access_events_created_idx
  on public.assessment_access_events (created_at desc);

create table public.assessment_retention_policy (
  singleton boolean primary key default true check (singleton),
  assessment_retention_days integer not null default 30 check (assessment_retention_days between 1 and 30),
  booking_retention_days integer not null default 30 check (booking_retention_days between 1 and 30),
  audit_retention_days integer not null default 365 check (audit_retention_days between 30 and 365),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.assessment_retention_policy (singleton) values (true);

insert into public.assessment_instruments (
  assessment_code, instrument_version, scoring_version, title, audience_group,
  age_bands, questions, scoring_config, source_url, validation_reference,
  rights_confirmed, is_active, disabled_reason
) values (
  'phq9-fa',
  'persian-community-2026-pending-rights',
  'phq9-total-v1',
  'PHQ-9، نسخهٔ فارسی',
  'adults',
  array['18_24', '25_44', '45_64', '65_plus'],
  '[]'::jsonb,
  '{"kind":"sum","questionIds":["q1","q2","q3","q4","q5","q6","q7","q8","q9"],"minimum":0,"maximum":3,"reverseQuestionIds":[]}'::jsonb,
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC13487115/',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC13487115/',
  false,
  false,
  'مجوز استفاده از متن دقیق فارسی برای این وب‌سایت احراز نشده است.'
) on conflict (assessment_code, instrument_version, scoring_version) do nothing;

create or replace function public.assessment_set_instrument_active(
  p_instrument_id uuid,
  p_active boolean,
  p_actor_id uuid
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text;
  v_rights_confirmed boolean;
  v_rights_reference text;
  v_validation_reference text;
  v_questions jsonb;
  v_scoring jsonb;
begin
  select assessment_code into v_code
    from public.assessment_instruments
    where id = p_instrument_id;

  if not found then
    raise exception 'instrument_not_found';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('assessment-instrument:' || v_code, 0));

  select rights_confirmed, rights_reference, validation_reference, questions, scoring_config
    into v_rights_confirmed, v_rights_reference, v_validation_reference, v_questions, v_scoring
    from public.assessment_instruments
    where id = p_instrument_id
    for update;

  if not found then
    raise exception 'instrument_not_found';
  end if;

  if p_active and (
    not v_rights_confirmed
    or length(btrim(coalesce(v_rights_reference, ''))) = 0
    or length(btrim(coalesce(v_validation_reference, ''))) = 0
    or jsonb_typeof(v_questions) <> 'array'
    or jsonb_array_length(v_questions) = 0
    or jsonb_typeof(v_scoring) <> 'object'
    or v_scoring = '{}'::jsonb
  ) then
    raise exception 'instrument_approval_requirements_missing';
  end if;

  if p_active then
    update public.assessment_instruments
      set is_active = false
      where assessment_code = v_code and is_active and id <> p_instrument_id;
  end if;

  update public.assessment_instruments
    set is_active = p_active
    where id = p_instrument_id;
end;
$$;

create or replace function public.assessment_set_retention_policy(
  p_assessment_days integer,
  p_booking_days integer,
  p_audit_days integer,
  p_actor_id uuid
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_assessment_days not between 1 and 30
    or p_booking_days not between 1 and 30
    or p_audit_days not between 30 and 365 then
    raise exception 'retention_policy_out_of_range';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('assessment-retention-policy', 0));

  update public.assessment_retention_policy
    set assessment_retention_days = p_assessment_days,
        booking_retention_days = p_booking_days,
        audit_retention_days = p_audit_days,
        updated_by = p_actor_id,
        updated_at = now()
    where singleton;

  update public.assessment_sessions
    set expires_at = least(expires_at, created_at + make_interval(days => p_assessment_days))
    where expires_at > created_at + make_interval(days => p_assessment_days);

  update public.assessment_booking_requests
    set expires_at = least(expires_at, created_at + make_interval(days => p_booking_days))
    where expires_at > created_at + make_interval(days => p_booking_days);
end;
$$;

create or replace function public.assessment_create_booking_request(
  p_name text,
  p_audience_group text,
  p_channel text,
  p_contact_detail text,
  p_consent_version text,
  p_expires_at timestamptz
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if p_consent_version <> 'booking-consent-fa-v1'
    or p_expires_at <= now()
    or p_expires_at > now() + interval '30 days' then
    raise exception 'invalid_booking_request';
  end if;

  insert into public.assessment_booking_requests (
    name, audience_group, channel, contact_detail, consent_version,
    consented_at, expires_at
  ) values (
    p_name, p_audience_group, p_channel, p_contact_detail, p_consent_version,
    now(), p_expires_at
  ) returning id into v_id;

  insert into public.assessment_access_events (
    actor_user_id, actor_role, action, target_type, target_id, outcome
  ) values (
    null, null, 'booking.create', 'booking_request', v_id::text, 'allowed'
  );

  return v_id;
end;
$$;

create or replace function public.assessment_set_admin_role(
  p_email text,
  p_role text,
  p_is_active boolean,
  p_actor_id uuid
) returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_email text := lower(btrim(p_email));
begin
  if v_email is null or position('@' in v_email) <= 1 or p_role is null or p_role not in ('intake', 'clinician', 'administrator') then
    raise exception 'invalid_admin_role';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('assessment-admin-roles', 0));

  insert into public.assessment_admins (email, role, is_active, created_by, created_at, updated_at)
    values (v_email, p_role, p_is_active, p_actor_id, now(), now())
    on conflict (email) do update
      set role = excluded.role,
          is_active = excluded.is_active,
          updated_at = now();

  if not exists (
    select 1 from public.assessment_admins
    where role = 'administrator' and is_active
  ) then
    raise exception 'at_least_one_active_administrator_required';
  end if;
end;
$$;

create or replace function public.assessment_purge_expired_data()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_audit_days integer;
begin
  select audit_retention_days into v_audit_days
    from public.assessment_retention_policy
    where singleton;

  delete from public.assessment_sessions where expires_at <= now();
  delete from public.assessment_booking_requests where expires_at <= now();
  delete from public.assessment_access_events
    where created_at <= now() - make_interval(days => coalesce(v_audit_days, 365));
end;
$$;

alter table public.assessment_admins enable row level security;
alter table public.assessment_instruments enable row level security;
alter table public.assessment_booking_requests enable row level security;
alter table public.assessment_case_notes enable row level security;
alter table public.assessment_access_events enable row level security;
alter table public.assessment_retention_policy enable row level security;

revoke all on table public.assessment_admins, public.assessment_instruments,
  public.assessment_booking_requests, public.assessment_case_notes,
  public.assessment_access_events, public.assessment_retention_policy
  from public, anon, authenticated;
grant all on table public.assessment_admins, public.assessment_instruments,
  public.assessment_booking_requests, public.assessment_case_notes,
  public.assessment_access_events, public.assessment_retention_policy
  to service_role;

revoke all on function public.assessment_set_instrument_active(uuid, boolean, uuid) from public, anon, authenticated;
revoke all on function public.assessment_set_retention_policy(integer, integer, integer, uuid) from public, anon, authenticated;
revoke all on function public.assessment_create_booking_request(text, text, text, text, text, timestamptz) from public, anon, authenticated;
revoke all on function public.assessment_set_admin_role(text, text, boolean, uuid) from public, anon, authenticated;
revoke all on function public.assessment_purge_expired_data() from public, anon, authenticated;
grant execute on function public.assessment_set_instrument_active(uuid, boolean, uuid) to service_role;
grant execute on function public.assessment_set_retention_policy(integer, integer, integer, uuid) to service_role;
grant execute on function public.assessment_create_booking_request(text, text, text, text, text, timestamptz) to service_role;
grant execute on function public.assessment_set_admin_role(text, text, boolean, uuid) to service_role;

select cron.unschedule(jobid)
  from cron.job
  where jobname = 'purge-expired-assessment-sessions';
select cron.schedule(
  'purge-expired-assessment-sessions',
  '0 * * * *',
  $$select public.assessment_purge_expired_data()$$
);

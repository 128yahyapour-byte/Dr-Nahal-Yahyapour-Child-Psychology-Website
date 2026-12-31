create table public.assessment_sessions (
  id uuid primary key default gen_random_uuid(),
  resume_token_hash text not null unique check (resume_token_hash ~ '^[a-f0-9]{64}$'),
  assessment_code text not null,
  instrument_version text not null,
  scoring_version text not null,
  consent_version text not null,
  audience_group text not null check (audience_group in ('children', 'parents', 'adults')),
  age_band text not null check (age_band in ('under_7', '7_11', '12_17', '18_24', '25_44', '45_64', '65_plus')),
  respondent_role text not null check (respondent_role in ('self', 'parent_guardian')),
  is_minor boolean not null,
  guardian_relationship text check (guardian_relationship in ('parent', 'legal_guardian')),
  guardian_consent boolean not null default false,
  guardian_consented_at timestamptz,
  participant_assent boolean not null default false,
  consented_at timestamptz not null,
  current_step integer not null default 0 check (current_step >= 0),
  revision integer not null default 0 check (revision >= 0),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  score jsonb check (score is null or jsonb_typeof(score) = 'object'),
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint assessment_age_matches_group check (
    (audience_group = 'adults' and age_band in ('18_24', '25_44', '45_64', '65_plus'))
    or (audience_group = 'children' and age_band in ('7_11', '12_17'))
    or (audience_group = 'parents' and age_band in ('under_7', '7_11', '12_17'))
  ),
  constraint assessment_respondent_matches_group check (
    (audience_group in ('children', 'adults') and respondent_role = 'self')
    or (audience_group = 'parents' and respondent_role = 'parent_guardian')
  ),
  constraint assessment_minor_matches_age check (
    is_minor = (age_band in ('under_7', '7_11', '12_17'))
  ),
  constraint assessment_minor_guardian_consent check (
    not is_minor or (
      guardian_consent
      and guardian_relationship in ('parent', 'legal_guardian')
      and guardian_consented_at is not null
    )
  ),
  constraint assessment_adult_has_no_guardian_consent check (
    is_minor or (not guardian_consent and guardian_relationship is null and guardian_consented_at is null)
  ),
  constraint assessment_minor_assent check (
    (age_band in ('7_11', '12_17') and participant_assent)
    or (age_band not in ('7_11', '12_17') and not participant_assent)
  ),
  constraint assessment_expiry_after_creation check (expires_at > created_at),
  constraint assessment_completion_has_score check (
    status <> 'completed' or score is not null
  )
);

create index assessment_sessions_expiry_idx on public.assessment_sessions (expires_at);
create index assessment_sessions_group_created_idx on public.assessment_sessions (audience_group, created_at desc);

alter table public.assessment_sessions enable row level security;
revoke all on table public.assessment_sessions from public, anon, authenticated;
grant all on table public.assessment_sessions to service_role;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'purge-expired-assessment-sessions',
  '17 3 * * *',
  $$delete from public.assessment_sessions where expires_at <= now()$$
);

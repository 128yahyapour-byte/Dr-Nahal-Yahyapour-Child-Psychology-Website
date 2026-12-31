alter table public.assessment_sessions
  drop constraint if exists assessment_report_id_format;

alter table public.assessment_sessions
  add constraint assessment_report_id_format check (
    report_id is null or report_id ~ '^[a-f0-9]{32}$'
  );

create table public.assessment_instruments (
  id uuid primary key default gen_random_uuid(),
  assessment_code text not null check (assessment_code ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
  instrument_version text not null check (instrument_version ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$'),
  scoring_version text not null check (scoring_version ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$'),
  title text not null check (length(btrim(title)) between 1 and 180),
  audience_group text not null check (audience_group in ('children', 'parents', 'adults')),
  age_bands text[] not null default '{}',
  questions jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array'),
  scoring_config jsonb not null default '{}'::jsonb check (jsonb_typeof(scoring_config) = 'object'),
  source_url text,
  validation_reference text,
  rights_reference text,
  rights_confirmed boolean not null default false,
  rights_confirmed_at timestamptz,
  disabled_reason text,
  is_active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (assessment_code, instrument_version, scoring_version),
  constraint assessment_instrument_age_bands check (
    cardinality(age_bands) > 0 and age_bands <@ array['under_7', '7_11', '12_17', '18_24', '25_44', '45_64', '65_plus']::text[]
  ),
  constraint assessment_instrument_rights_check check (
    not rights_confirmed or (
      rights_confirmed_at is not null
      and length(btrim(coalesce(rights_reference, ''))) > 0
      and length(btrim(coalesce(validation_reference, ''))) > 0
    )
  ),
  constraint assessment_instrument_active_check check (
    not is_active or (
      rights_confirmed
      and rights_confirmed_at is not null
      and length(btrim(coalesce(rights_reference, ''))) > 0
      and length(btrim(coalesce(validation_reference, ''))) > 0
      and jsonb_array_length(questions) > 0
      and scoring_config <> '{}'::jsonb
    )
  )
);

create unique index assessment_instruments_one_active_per_code
  on public.assessment_instruments (assessment_code)
  where is_active;
create index assessment_instruments_catalog_idx
  on public.assessment_instruments (assessment_code, created_at desc);

alter table public.assessment_instruments enable row level security;
revoke all on table public.assessment_instruments from public, anon, authenticated;
grant all on table public.assessment_instruments to service_role;

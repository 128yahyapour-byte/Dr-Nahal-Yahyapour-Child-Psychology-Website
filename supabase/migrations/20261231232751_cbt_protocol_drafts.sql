create table public.assessment_cbt_protocols (
  id uuid primary key default gen_random_uuid(),
  assessment_session_id uuid not null unique references public.assessment_sessions(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'approved', 'rejected')),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  source_scoring_version text not null check (length(btrim(source_scoring_version)) > 0),
  source_score jsonb not null check (jsonb_typeof(source_score) = 'object'),
  goal_codes jsonb not null default '{}'::jsonb check (jsonb_typeof(goal_codes) = 'object'),
  clinical_input jsonb not null default '{}'::jsonb check (jsonb_typeof(clinical_input) = 'object'),
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  rejected_by uuid references auth.users(id) on delete set null,
  rejected_at timestamptz,
  rejection_reason text check (rejection_reason is null or length(rejection_reason) <= 1000),
  review_due_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint assessment_cbt_approval_fields check (
    (status = 'approved' and approved_by is not null and approved_at is not null)
    or status <> 'approved'
  ),
  constraint assessment_cbt_rejection_fields check (
    (status = 'rejected' and rejected_by is not null and rejected_at is not null)
    or status <> 'rejected'
  )
);

create index assessment_cbt_protocols_status_idx
  on public.assessment_cbt_protocols (status, updated_at desc);
create index assessment_cbt_protocols_updated_idx
  on public.assessment_cbt_protocols (updated_at desc);

alter table public.assessment_cbt_protocols enable row level security;
revoke all on table public.assessment_cbt_protocols from public, anon, authenticated;
grant all on table public.assessment_cbt_protocols to service_role;

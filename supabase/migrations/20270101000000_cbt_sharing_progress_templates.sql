create table public.assessment_cbt_protocol_shares (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.assessment_cbt_protocols(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint assessment_cbt_share_expiry_after_creation check (expires_at > created_at)
);

create index assessment_cbt_protocol_shares_protocol_idx
  on public.assessment_cbt_protocol_shares (protocol_id, created_at desc);
create index assessment_cbt_protocol_shares_expiry_idx
  on public.assessment_cbt_protocol_shares (expires_at);

create table public.assessment_cbt_progress (
  id uuid primary key default gen_random_uuid(),
  protocol_id uuid not null references public.assessment_cbt_protocols(id) on delete cascade,
  goal_key text not null check (goal_key ~ '^(short|long):[0-9]{1,2}$'),
  goal_label text not null check (length(btrim(goal_label)) between 1 and 300),
  recorded_on date not null,
  score integer not null check (score between 0 and 10),
  homework_status text not null check (homework_status in ('done', 'partial', 'not_done')),
  note text check (note is null or length(note) <= 1000),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint assessment_cbt_progress_unique_entry unique (protocol_id, goal_key, recorded_on)
);

create index assessment_cbt_progress_protocol_idx
  on public.assessment_cbt_progress (protocol_id, recorded_on desc);

create table public.assessment_cbt_templates (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('homework', 'parent_training')),
  target_group text not null check (target_group in ('child', 'adolescent', 'parent', 'adult')),
  title text not null check (length(btrim(title)) between 1 and 200),
  body text not null check (length(btrim(body)) between 1 and 4000),
  is_active boolean not null default true,
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index assessment_cbt_templates_group_idx
  on public.assessment_cbt_templates (kind, target_group, is_active, title);

alter table public.assessment_cbt_protocol_shares enable row level security;
alter table public.assessment_cbt_progress enable row level security;
alter table public.assessment_cbt_templates enable row level security;

revoke all on table public.assessment_cbt_protocol_shares,
  public.assessment_cbt_progress,
  public.assessment_cbt_templates
  from public, anon, authenticated;
grant all on table public.assessment_cbt_protocol_shares,
  public.assessment_cbt_progress,
  public.assessment_cbt_templates
  to service_role;

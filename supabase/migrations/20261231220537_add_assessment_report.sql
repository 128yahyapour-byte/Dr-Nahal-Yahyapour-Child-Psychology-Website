alter table public.assessment_sessions
  add column report_id text,
  add column report_token_hash text,
  add column report_expires_at timestamptz,
  add column admin_notified_at timestamptz,
  add column email_consent boolean not null default false,
  add column email_consented_at timestamptz,
  add column report_emailed_at timestamptz;

alter table public.assessment_sessions
  add constraint assessment_report_id_format check (
    report_id is null or report_id ~ '^[a-f0-9]{16}$'
  ),
  add constraint assessment_report_token_hash_format check (
    report_token_hash is null or report_token_hash ~ '^[a-f0-9]{64}$'
  ),
  add constraint assessment_report_pair check (
    (report_id is null and report_token_hash is null and report_expires_at is null)
    or (report_id is not null and report_token_hash is not null and report_expires_at is not null)
  ),
  add constraint assessment_report_requires_completed check (
    report_id is null or status = 'completed'
  ),
  add constraint assessment_report_expiry_window check (
    report_expires_at is null or report_expires_at > created_at
  ),
  add constraint assessment_email_consent_pair check (
    (email_consent and email_consented_at is not null)
    or (not email_consent and email_consented_at is null)
  ),
  add constraint assessment_report_email_requires_consent check (
    report_emailed_at is null or (email_consent and email_consented_at is not null)
  );

create unique index assessment_sessions_report_id_idx
  on public.assessment_sessions (report_id) where report_id is not null;

create unique index assessment_sessions_report_token_hash_idx
  on public.assessment_sessions (report_token_hash) where report_token_hash is not null;

select cron.unschedule('purge-expired-assessment-sessions');

select cron.schedule(
  'purge-expired-assessment-sessions',
  '0 * * * *',
  $$delete from public.assessment_sessions where expires_at <= now()$$
);

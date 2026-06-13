create extension if not exists pg_cron;
create extension if not exists net;

select cron.schedule(
  'sync-calendar-every-15-minutes',
  '*/15 * * * *',
  $$
  select net.http_post(
    url:='<SUPABASE_PROJECT_URL>/functions/v1/sync',
    headers:='{"Content-Type":"application/json","Authorization":"Bearer <SUPABASE_SERVICE_ROLE_KEY>"}'::jsonb,
    body:='{}'::jsonb
  ) as request_id;
  $$
);

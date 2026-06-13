-- Sync results table
create table if not exists sync_results (
  id uuid default uuid_generate_v4() primary key,
  job_id text,
  provider text,
  status text,
  message text,
  changes_applied integer default 0,
  started_at timestamp with time zone,
  completed_at timestamp with time zone,
  error text,
  metadata jsonb default '{}',
  created_at timestamp with time zone default now()
);

create index if not exists idx_sync_results_job_id on sync_results(job_id);
create index if not exists idx_sync_results_provider on sync_results(provider);
create index if not exists idx_sync_results_created_at on sync_results(created_at desc);

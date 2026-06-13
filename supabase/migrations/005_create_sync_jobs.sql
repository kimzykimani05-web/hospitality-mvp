-- Sync jobs table
create table if not exists sync_jobs (
  id uuid default uuid_generate_v4() primary key,
  provider text not null,
  room_id uuid references rooms(id),
  external_calendar_id text,
  start_at timestamp with time zone,
  end_at timestamp with time zone,
  status text default 'pending',
  retry_count integer default 0,
  max_retries integer default 5,
  last_sync_at timestamp with time zone,
  next_sync_at timestamp with time zone default now(),
  metadata jsonb default '{}',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create index if not exists idx_sync_jobs_due on sync_jobs(status, next_sync_at, retry_count, max_retries);
create index if not exists idx_sync_jobs_provider on sync_jobs(provider);
create index if not exists idx_sync_jobs_room_id on sync_jobs(room_id);

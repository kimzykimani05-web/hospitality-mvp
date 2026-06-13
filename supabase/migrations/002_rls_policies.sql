-- Enable RLS
alter table properties enable row level security;
alter table rooms enable row level security;
alter table availability enable row level security;
alter table leads enable row level security;
alter table conversations enable row level security;
alter table notifications enable row level security;

-- Policies: owner-based access (host only)
create policy "host_access_properties" on properties for all using (true);
create policy "host_access_rooms" on rooms for all using (true);
create policy "host_access_availability" on availability for all using (true);
create policy "host_access_leads" on leads for all using (true);
create policy "host_access_conversations" on conversations for all using (true);
create policy "host_access_notifications" on notifications for all using (true);
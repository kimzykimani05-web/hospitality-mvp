-- Properties table
create table properties (
  id uuid default uuid_generate_v4() primary key,
  name text,
  description text,
  address text,
  host_chat_id text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Rooms table
create table rooms (
  id uuid default uuid_generate_v4() primary key,
  property_id uuid references properties(id),
  name text,
  description text,
  max_guests integer default 1,
  base_price numeric,
  is_available boolean default true,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Availability table
create table availability (
  id uuid default uuid_generate_v4() primary key,
  room_id uuid references rooms(id),
  date date,
  is_available boolean default true,
  price numeric,
  created_at timestamp with time zone default now()
);

-- Leads table (inquiries)
create table leads (
  id uuid default uuid_generate_v4() primary key,
  room_id uuid references rooms(id),
  check_in date,
  check_out date,
  guest_name text,
  guest_contact text,
  message text,
  status text default 'pending',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Conversations table
create table conversations (
  id uuid default uuid_generate_v4() primary key,
  chat_id text unique,
  channel text default 'telegram',
  role text default 'guest',
  current_step text default 'start',
  collected_data jsonb default '{}',
  updated_at timestamp with time zone default now()
);

-- Notifications table
create table notifications (
  id uuid default uuid_generate_v4() primary key,
  lead_id uuid references leads(id),
  channel text default 'telegram',
  recipient_id text,
  message text,
  status text default 'pending',
  sent_at timestamp with time zone,
  created_at timestamp with time zone default now()
);

-- Indexes
create index idx_rooms_available on rooms(is_available);
create index idx_leads_pending on leads(status);
create index idx_conversations_chat on conversations(chat_id);
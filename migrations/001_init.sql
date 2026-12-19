create table if not exists app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  owner_key text primary key,
  display_name text not null default '',
  email text not null default '',
  plan text not null default 'free',
  privacy_ack_at timestamptz,
  onboarded_at timestamptz,
  onboarding_step text not null default 'privacy',
  timezone text not null default 'UTC',
  digest_enabled boolean not null default true,
  quiet_hours_enabled boolean not null default false,
  quiet_start text not null default '18:00',
  quiet_end text not null default '08:00',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sources (
  id text primary key,
  owner_key text not null,
  kind text not null,
  provider text not null,
  account_label text not null,
  account_email text not null default '',
  status text not null default 'connected',
  sample boolean not null default true,
  encrypted_refresh_token text,
  encrypted_access_token text,
  token_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists preferences (
  id text primary key,
  owner_key text not null,
  kind text not null,
  value text not null,
  origin text not null,
  created_at timestamptz not null default now()
);

create table if not exists scans (
  id text primary key,
  owner_key text not null,
  source_id text,
  mode text not null,
  status text not null,
  message_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists log_items (
  id text primary key,
  owner_key text not null,
  scan_id text not null,
  source_id text,
  external_id text not null,
  from_name text not null,
  from_email text not null,
  subject text not null,
  snippet text not null,
  received_at timestamptz not null,
  priority text not null,
  reason text not null,
  corrected_priority text,
  correction text,
  created_at timestamptz not null default now()
);

create table if not exists chat_messages (
  id text primary key,
  owner_key text not null,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists usage_days (
  owner_key text not null,
  day text not null,
  scans integer not null default 0,
  chats integer not null default 0,
  primary key (owner_key, day)
);

create index if not exists sources_owner_idx on sources (owner_key);
create index if not exists preferences_owner_idx on preferences (owner_key);
create index if not exists log_items_owner_idx on log_items (owner_key, created_at desc);
create index if not exists chat_owner_idx on chat_messages (owner_key, created_at);
create index if not exists scans_owner_idx on scans (owner_key, created_at desc);

alter table usage_days add column if not exists log_checks integer not null default 0;

create table if not exists log_checks (
  id text primary key,
  owner_key text not null,
  query text not null,
  intent text not null default 'search',
  match_count integer not null default 0,
  result_json text not null default '[]',
  watch_kind text,
  watch_value text,
  promoted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists log_checks_owner_idx on log_checks (owner_key, created_at desc);

create table if not exists app_owner (
  id integer primary key default 1 check (id = 1),
  user_id bigint not null,
  claimed_at timestamptz not null default now()
);

create table if not exists form_rate_limits (
  bucket text primary key,
  window_start timestamptz not null default now(),
  hit_count integer not null default 0
);

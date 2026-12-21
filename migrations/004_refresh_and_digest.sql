alter table refresh_runs add column if not exists added_count integer;
alter table refresh_runs add column if not exists updated_count integer;
alter table refresh_runs add column if not exists active_count integer;
alter table refresh_runs add column if not exists error text;
alter table refresh_runs add column if not exists trigger text;

create table if not exists refresh_lock (
  id integer primary key default 1 check (id = 1),
  locked_at timestamptz,
  locked_by text
);

create table if not exists digest_previews (
  id integer primary key default 1 check (id = 1),
  generated_at timestamptz not null default now(),
  subject text not null,
  html text not null,
  text_body text not null,
  listing_count integer not null default 0
);

alter table digest_previews add column if not exists last_attempt_at timestamptz;
alter table digest_previews add column if not exists last_send_status text;
alter table digest_previews add column if not exists last_sent_count integer;

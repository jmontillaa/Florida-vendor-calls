create table if not exists listings (
  id text primary key,
  name text not null,
  start_date date not null,
  end_date date not null,
  city text not null,
  region text not null,
  category text not null,
  booth_fee text not null,
  booth_fee_amount numeric,
  application_deadline date,
  source_name text not null,
  source_url text not null,
  apply_url text not null,
  featured boolean not null default false,
  first_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  active boolean not null default true
);

create index if not exists listings_deadline_idx on listings (application_deadline, start_date);
create index if not exists listings_region_idx on listings (region);
create index if not exists listings_category_idx on listings (category);
create index if not exists listings_active_idx on listings (active);

create table if not exists newsletter_signups (
  id bigserial primary key,
  email text not null,
  region text,
  vendor_type text,
  created_at timestamptz not null default now()
);

create unique index if not exists newsletter_signups_email_idx on newsletter_signups (lower(email));

create table if not exists organizer_submissions (
  id bigserial primary key,
  organizer_name text not null,
  email text not null,
  event_name text not null,
  city text not null,
  start_date date,
  end_date date,
  apply_url text,
  plan text not null,
  notes text,
  payment_status text not null default 'preview_unpaid',
  created_at timestamptz not null default now()
);

create table if not exists pro_waitlist (
  id bigserial primary key,
  email text not null,
  city text,
  category text,
  created_at timestamptz not null default now()
);

create unique index if not exists pro_waitlist_email_idx on pro_waitlist (lower(email));

create table if not exists refresh_runs (
  id bigserial primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  listing_count integer,
  festapply_ok boolean,
  eventeny_ok boolean,
  notes text
);

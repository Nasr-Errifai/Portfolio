-- Nasr Errifai portfolio — Supabase schema
-- Run this in Supabase Dashboard -> SQL Editor, then run seed.sql.

create table if not exists public.profile (
  id int primary key,
  data jsonb not null
);

create table if not exists public.projects (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  featured boolean not null default false,
  visible boolean not null default true,
  sort_order int not null default 0,
  problem text not null default '',
  description text not null default '',
  tags text[] not null default '{}',
  github text not null default '',
  live text not null default '',
  execute text not null default ''
);

create table if not exists public.certificates (
  id bigint generated always as identity primary key,
  title text not null,
  issuer text not null,
  topic text not null,
  verify_url text not null default '',
  visible boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.skills (
  id bigint generated always as identity primary key,
  category text not null,
  name text not null
);

create table if not exists public.education (
  id bigint generated always as identity primary key,
  period text not null,
  title text not null,
  school text not null,
  description text not null default ''
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  subject text not null default '',
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Visitor analytics. Privacy: visitor_hash is a SHA-256 hash of a random
-- browser id. Raw IP addresses are never stored.
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  visitor_hash text not null,
  path text not null default '/',
  referrer text not null default '',
  device text not null default 'desktop',
  browser text not null default 'Other',
  created_at timestamptz not null default now()
);

create index if not exists visits_created_at_idx on public.visits (created_at desc);

-- Row Level Security: public can READ content, nobody public can write.
-- The FastAPI backend uses the service role key, which bypasses RLS.
alter table public.profile enable row level security;
alter table public.projects enable row level security;
alter table public.certificates enable row level security;
alter table public.skills enable row level security;
alter table public.education enable row level security;
alter table public.messages enable row level security;
alter table public.visits enable row level security;

create policy "public read profile" on public.profile for select using (true);
create policy "public read projects" on public.projects for select using (true);
create policy "public read certificates" on public.certificates for select using (true);
create policy "public read skills" on public.skills for select using (true);
create policy "public read education" on public.education for select using (true);
-- messages + visits: no public policy at all -> only the backend service role can read/write.

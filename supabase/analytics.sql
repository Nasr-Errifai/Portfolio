-- Nasr Errifai portfolio — visitor analytics table.
-- Run this ONCE in Supabase Dashboard -> SQL Editor on the existing
-- "Portfolio" project. It only creates the visits table.
-- Privacy: visitor_hash is a SHA-256 hash of a random browser id.
-- Raw IP addresses are never stored.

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

-- Row Level Security with NO public policies:
-- only the FastAPI backend (service role key) can read or write visits.
alter table public.visits enable row level security;

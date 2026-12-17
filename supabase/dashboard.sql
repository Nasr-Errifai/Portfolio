-- Nasr Errifai portfolio — dashboard upgrade for an EXISTING Supabase project.
-- Run this ONCE in Supabase Dashboard -> SQL Editor, together with
-- analytics.sql. It adds the columns the new admin dashboard uses:
-- show/hide + ordering for projects/certificates, read flag for messages.
-- Safe to run more than once.

alter table public.projects
  add column if not exists visible boolean not null default true,
  add column if not exists sort_order int not null default 0;

alter table public.certificates
  add column if not exists visible boolean not null default true,
  add column if not exists sort_order int not null default 0;

alter table public.messages
  add column if not exists read boolean not null default false;

-- Give existing rows a stable starting order (by id).
update public.projects p
set sort_order = ranked.rn - 1
from (select id, row_number() over (order by id) as rn from public.projects) ranked
where p.id = ranked.id and p.sort_order = 0;

update public.certificates c
set sort_order = ranked.rn - 1
from (select id, row_number() over (order by id) as rn from public.certificates) ranked
where c.id = ranked.id and c.sort_order = 0;

-- Certificate image shown on the site card (uploaded from /admin)
alter table public.certificates add column if not exists image_url text not null default '';
alter table public.certificates add column if not exists credential_id text not null default '';

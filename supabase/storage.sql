-- Public bucket for admin-uploaded photo + CV (portfolio-assets)
insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "portfolio-assets public read" on storage.objects;
create policy "portfolio-assets public read"
  on storage.objects for select
  using (bucket_id = 'portfolio-assets');

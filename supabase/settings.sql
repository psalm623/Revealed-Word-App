-- Church-wide settings editable by admins in the app (YouTube channel, contact details).
-- Run this in Supabase > SQL Editor AFTER schema.sql.

create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz default now()
);
alter table public.app_settings enable row level security;

drop policy if exists "read settings" on public.app_settings;
drop policy if exists "admin settings" on public.app_settings;
create policy "read settings" on public.app_settings for select using (auth.role() = 'authenticated');
create policy "admin settings" on public.app_settings for all using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.app_settings to authenticated;

insert into public.app_settings (key, value) values
  ('youtube_url', null),
  ('contact_email', null),
  ('contact_phone', null)
on conflict (key) do nothing;

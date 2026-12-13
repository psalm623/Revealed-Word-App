-- Revealed Word of God Global Ministry — Supabase schema
-- Run this whole file in Supabase Dashboard > SQL Editor.

-- ========== PROFILES ==========
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'member' check (role in ('member','admin')),
  created_at timestamptz default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ========== CONTENT ==========
create table if not exists public.devotionals (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  title text not null,
  scripture_ref text,
  scripture_text text,
  body text not null,
  prayer text,
  confession text,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

create table if not exists public.study_outlines (
  id uuid primary key default gen_random_uuid(),
  study_date date not null,
  topic text not null,
  memory_verse text,
  bible_reading text,
  introduction text,
  points jsonb not null default '[]',      -- [{ "heading": "...", "content": "...", "scriptures": "..." }]
  questions jsonb not null default '[]',   -- ["question 1", ...]
  conclusion text,
  created_at timestamptz default now()
);

create table if not exists public.sermons (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  preacher text,
  description text,
  media_type text not null check (media_type in ('audio','video')),
  media_url text not null,
  preached_on date default current_date,
  created_at timestamptz default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  event_date timestamptz,
  location text,
  created_at timestamptz default now()
);

-- ========== MEMBER ACTIVITY ==========
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,              -- e.g. "Sunday Service", "Bible Study"
  service_date date not null default current_date,
  is_open boolean not null default true,
  created_at timestamptz default now()
);

-- optional code announced in church; admin-only table so members can't read it
create table if not exists public.service_codes (
  service_id uuid primary key references public.services(id) on delete cascade,
  code text not null
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  service_id uuid not null references public.services(id) on delete cascade,
  checked_in_at timestamptz default now(),
  unique (user_id, service_id)
);

create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  request text not null,
  is_anonymous boolean default false,
  status text default 'open' check (status in ('open','prayed','answered')),
  created_at timestamptz default now()
);

create table if not exists public.devotional_reads (
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  devotional_id uuid references public.devotionals(id) on delete cascade,
  read_at timestamptz default now(),
  primary key (user_id, devotional_id)
);

-- ========== RLS ==========
alter table public.profiles enable row level security;
alter table public.devotionals enable row level security;
alter table public.study_outlines enable row level security;
alter table public.sermons enable row level security;
alter table public.announcements enable row level security;
alter table public.services enable row level security;
alter table public.service_codes enable row level security;
alter table public.attendance enable row level security;
alter table public.prayer_requests enable row level security;
alter table public.devotional_reads enable row level security;

-- profiles: see/update own; admins see all. Role can't be self-escalated (see trigger below).
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

create or replace function public.protect_role() returns trigger language plpgsql as $$
begin
  -- auth.uid() is null in the SQL Editor / server side, so those changes are allowed
  if new.role <> old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end; $$;
drop trigger if exists protect_role on public.profiles;
create trigger protect_role before update on public.profiles for each row execute function public.protect_role();

-- content: signed-in users read, admins write
do $$
declare t text;
begin
  foreach t in array array['devotionals','study_outlines','sermons','announcements','services'] loop
    execute format('create policy "read %1$s" on public.%1$s for select using (auth.role() = ''authenticated'')', t);
    execute format('create policy "admin write %1$s" on public.%1$s for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- attendance: members check themselves in (only for open services); admins see all
create policy "attendance read" on public.attendance for select using (user_id = auth.uid() or public.is_admin());
create policy "attendance insert" on public.attendance for insert with check (
  user_id = auth.uid() and exists (select 1 from public.services s where s.id = service_id and s.is_open)
);

-- prayer requests: own + admins (pastoral team)
create policy "prayer read" on public.prayer_requests for select using (user_id = auth.uid() or public.is_admin());
create policy "prayer insert" on public.prayer_requests for insert with check (user_id = auth.uid());
create policy "prayer admin update" on public.prayer_requests for update using (public.is_admin());

create policy "reads own" on public.devotional_reads for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- check-in with code validation done server-side so the code isn't exposed
create or replace function public.check_in(p_service uuid, p_code text default null) returns void
language plpgsql security definer set search_path = public as $$
declare s public.services; c text;
begin
  select * into s from public.services where id = p_service;
  if s.id is null or not s.is_open then raise exception 'Check-in is closed for this service'; end if;
  select code into c from public.service_codes where service_id = p_service;
  if c is not null and coalesce(upper(trim(p_code)),'') <> upper(trim(c)) then
    raise exception 'Incorrect check-in code';
  end if;
  insert into public.attendance (user_id, service_id) values (auth.uid(), p_service)
  on conflict do nothing;
end; $$;

create policy "admin codes" on public.service_codes for all using (public.is_admin()) with check (public.is_admin());
create or replace function public.service_has_code(p_service uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.service_codes where service_id = p_service);
$$;

-- ========== STORAGE (sermon media) ==========
insert into storage.buckets (id, name, public) values ('sermons', 'sermons', true)
on conflict (id) do nothing;

create policy "sermon media public read" on storage.objects for select using (bucket_id = 'sermons');
create policy "sermon media admin upload" on storage.objects for insert with check (bucket_id = 'sermons' and public.is_admin());
create policy "sermon media admin delete" on storage.objects for delete using (bucket_id = 'sermons' and public.is_admin());

-- After signing up in the app, make yourself admin:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');

-- ========== GRANTS ==========
-- Newer Supabase projects may not auto-grant table access. RLS policies above still decide which rows each user can touch.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

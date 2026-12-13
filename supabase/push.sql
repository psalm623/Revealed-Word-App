-- Push notifications for new devotionals and sermons.
-- Run this in Supabase > SQL Editor AFTER schema.sql.
-- Requires extensions pg_net and pg_cron (Database > Extensions; this script enables them).

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ========== DEVICE TOKENS ==========
create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  platform text,
  updated_at timestamptz default now()
);
alter table public.push_tokens enable row level security;
drop policy if exists "own tokens" on public.push_tokens;
create policy "own tokens" on public.push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_tokens to authenticated;

-- Save a token for the signed-in user (moves it over if the phone changed accounts)
create or replace function public.register_push_token(p_token text, p_platform text) returns void
language sql security definer set search_path = public as $$
  insert into public.push_tokens (token, user_id, platform, updated_at)
  values (p_token, auth.uid(), p_platform, now())
  on conflict (token) do update set user_id = auth.uid(), platform = excluded.platform, updated_at = now();
$$;
grant execute on function public.register_push_token(text, text) to authenticated;

-- ========== SENDER ==========
-- Sends one notification to every registered device via Expo's push service (100 per request).
create or replace function public.send_push_to_all(p_title text, p_body text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare batch jsonb;
begin
  for batch in
    select jsonb_agg(jsonb_build_object(
      'to', token, 'title', p_title, 'body', p_body, 'data', p_data,
      'sound', 'default', 'channelId', 'default', 'priority', 'high'))
    from (select token, (row_number() over (order by token) - 1) / 100 as grp from public.push_tokens) t
    group by grp
  loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := batch,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
  end loop;
end; $$;
revoke execute on function public.send_push_to_all(text, text, jsonb) from public, anon, authenticated;

-- ========== TRIGGERS ==========
-- Remember which devotionals have been announced so none is sent twice.
alter table public.devotionals add column if not exists notified_at timestamptz;

create or replace function public.notify_devotional(d public.devotionals) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.send_push_to_all(
    'Today''s Devotional 📖',
    d.title || coalesce(' — ' || d.scripture_ref, ''),
    jsonb_build_object('url', '/devotional/' || d.id));
  update public.devotionals set notified_at = now() where id = d.id;
end; $$;

-- Lagos time decides what "today" is.
create or replace function public.on_devotional_saved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.notified_at is null and new.date = (now() at time zone 'Africa/Lagos')::date then
    perform public.notify_devotional(new);
  end if;
  return new;
end; $$;
drop trigger if exists devotional_push on public.devotionals;
create trigger devotional_push after insert or update of date on public.devotionals
  for each row execute function public.on_devotional_saved();

create or replace function public.on_sermon_added() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.send_push_to_all(
    case when new.media_type = 'video' then 'New Sermon Video 🎥' else 'New Sermon Audio 🎧' end,
    new.title || coalesce(' — ' || new.preacher, ''),
    jsonb_build_object('url', '/sermon/' || new.id));
  return new;
end; $$;
drop trigger if exists sermon_push on public.sermons;
create trigger sermon_push after insert on public.sermons
  for each row execute function public.on_sermon_added();

-- ========== DAILY JOB ==========
-- Every day at 06:00 Lagos (05:00 UTC) announce a scheduled devotional that hasn't been sent yet.
create or replace function public.send_scheduled_devotional() returns void
language plpgsql security definer set search_path = public as $$
declare d public.devotionals;
begin
  select * into d from public.devotionals
  where date = (now() at time zone 'Africa/Lagos')::date and notified_at is null;
  if d.id is not null then perform public.notify_devotional(d); end if;
end; $$;

select cron.unschedule('daily-devotional-push') where exists (select 1 from cron.job where jobname = 'daily-devotional-push');
select cron.schedule('daily-devotional-push', '0 5 * * *', 'select public.send_scheduled_devotional()');

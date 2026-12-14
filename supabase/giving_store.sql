-- Giving (bank transfer details), the ebook store (pay by transfer + proof, admin approves),
-- and bulk-upload support. Run this in Supabase > SQL Editor AFTER schema.sql.

-- ========== BULK UPLOAD ==========
-- One Sunday Scriptural Study outline per date, so a re-uploaded spreadsheet updates instead of duplicating.
-- (If this fails, two outlines share a date: delete one and run again.)
create unique index if not exists study_outlines_date_key on public.study_outlines (study_date);

-- ========== BANK ACCOUNTS ==========
-- kind = 'giving' (tithes, offerings ... shown on the Give screen)
--      | 'books'  (shown when paying for an ebook)
create table if not exists public.giving_accounts (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'giving' check (kind in ('giving','books')),
  purpose text not null,
  bank_name text not null,
  account_name text not null,
  account_number text not null,
  note text,
  sort int not null default 0,
  created_at timestamptz default now()
);

-- ========== EBOOK STORE ==========
create table if not exists public.ebooks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  description text,
  price_kobo bigint not null default 0 check (price_kobo >= 0),   -- 0 = free
  cover_url text,
  file_path text not null,          -- path inside the private "ebooks" bucket
  is_published boolean not null default true,
  created_at timestamptz default now()
);

-- A member's request to own a book. Paid books start 'pending' with proof of transfer;
-- an admin approves (book unlocks) or rejects (with a reason).
create table if not exists public.ebook_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  amount_kobo bigint not null,
  proof_path text,                  -- path inside the private "payment-proofs" bucket
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz default now()
);
create unique index if not exists one_active_request on public.ebook_purchases (user_id, ebook_id) where status in ('pending','approved');

-- ========== RLS ==========
alter table public.giving_accounts enable row level security;
alter table public.ebooks enable row level security;
alter table public.ebook_purchases enable row level security;

drop policy if exists "read giving accounts" on public.giving_accounts;
drop policy if exists "admin giving accounts" on public.giving_accounts;
create policy "read giving accounts" on public.giving_accounts for select using (auth.role() = 'authenticated');
create policy "admin giving accounts" on public.giving_accounts for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "read ebooks" on public.ebooks;
drop policy if exists "admin ebooks" on public.ebooks;
create policy "read ebooks" on public.ebooks for select using (auth.role() = 'authenticated' and (is_published or public.is_admin()));
create policy "admin ebooks" on public.ebooks for all using (public.is_admin()) with check (public.is_admin());

-- Members read their own requests; they create them only through submit_ebook_payment(); admins review.
drop policy if exists "read own purchases" on public.ebook_purchases;
drop policy if exists "admin review purchases" on public.ebook_purchases;
create policy "read own purchases" on public.ebook_purchases for select using (user_id = auth.uid() or public.is_admin());
create policy "admin review purchases" on public.ebook_purchases for update using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.giving_accounts, public.ebooks to authenticated;
grant select, update on public.ebook_purchases to authenticated;

-- Get a book: free books unlock at once; paid books need proof of transfer and wait for approval.
create or replace function public.submit_ebook_payment(p_ebook uuid, p_proof_path text default null) returns text
language plpgsql security definer set search_path = public as $$
declare b public.ebooks;
begin
  select * into b from public.ebooks where id = p_ebook and is_published;
  if b.id is null then raise exception 'Ebook not found'; end if;
  if exists (select 1 from public.ebook_purchases where user_id = auth.uid() and ebook_id = p_ebook and status = 'approved') then
    return 'approved';
  end if;
  if b.price_kobo = 0 then
    insert into public.ebook_purchases (user_id, ebook_id, amount_kobo, status, reviewed_at)
    values (auth.uid(), p_ebook, 0, 'approved', now());
    return 'approved';
  end if;
  if p_proof_path is null or p_proof_path not like auth.uid()::text || '/%' then
    raise exception 'Please upload your proof of transfer';
  end if;
  -- Replace an earlier pending request (e.g. the member uploaded a clearer receipt).
  delete from public.ebook_purchases where user_id = auth.uid() and ebook_id = p_ebook and status = 'pending';
  insert into public.ebook_purchases (user_id, ebook_id, amount_kobo, proof_path)
  values (auth.uid(), p_ebook, b.price_kobo, p_proof_path);
  return 'pending';
end; $$;
grant execute on function public.submit_ebook_payment(uuid, text) to authenticated;

-- Stamp who reviewed a request.
create or replace function public.stamp_review() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> old.status then new.reviewed_by := auth.uid(); new.reviewed_at := now(); end if;
  return new;
end; $$;
drop trigger if exists stamp_review on public.ebook_purchases;
create trigger stamp_review before update on public.ebook_purchases for each row execute function public.stamp_review();

-- ========== STORAGE ==========
insert into storage.buckets (id, name, public) values ('ebook-covers', 'ebook-covers', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('ebooks', 'ebooks', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('payment-proofs', 'payment-proofs', false) on conflict (id) do nothing;

drop policy if exists "covers public read" on storage.objects;
drop policy if exists "covers admin write" on storage.objects;
drop policy if exists "ebooks admin write" on storage.objects;
drop policy if exists "ebooks admin delete" on storage.objects;
drop policy if exists "ebooks buyers read" on storage.objects;
drop policy if exists "proofs own upload" on storage.objects;
drop policy if exists "proofs own or admin read" on storage.objects;

create policy "covers public read" on storage.objects for select using (bucket_id = 'ebook-covers');
create policy "covers admin write" on storage.objects for insert with check (bucket_id = 'ebook-covers' and public.is_admin());
create policy "ebooks admin write" on storage.objects for insert with check (bucket_id = 'ebooks' and public.is_admin());
create policy "ebooks admin delete" on storage.objects for delete using (bucket_id in ('ebooks','ebook-covers') and public.is_admin());

-- Only admins and members whose request was approved can download the book.
create policy "ebooks buyers read" on storage.objects for select using (
  bucket_id = 'ebooks' and (
    public.is_admin() or exists (
      select 1 from public.ebooks e join public.ebook_purchases p on p.ebook_id = e.id
      where e.file_path = storage.objects.name and p.user_id = auth.uid() and p.status = 'approved'
    )
  )
);

-- Proofs: members upload into a folder named after their user id; they and admins can view them.
create policy "proofs own upload" on storage.objects for insert with check (
  bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "proofs own or admin read" on storage.objects for select using (
  bucket_id = 'payment-proofs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
);

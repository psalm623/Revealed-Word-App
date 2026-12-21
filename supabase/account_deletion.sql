-- In-app account deletion (required by the App Store). Run once in the Supabase SQL Editor.

-- Members may delete their own proof-of-transfer files (the app removes them before deleting the account).
drop policy if exists "Delete own payment proofs" on storage.objects;
create policy "Delete own payment proofs" on storage.objects for delete to authenticated using (
  bucket_id = 'payment-proofs' and (storage.foldername(name))[1] = auth.uid()::text
);

-- Deletes the signed-in user. Profile, attendance, prayer requests, reads, purchases and push tokens
-- are removed by their "on delete cascade" links; content an admin posted is kept but unlinked.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  update public.devotionals set created_by = null where created_by = uid;
  update public.ebook_purchases set reviewed_by = null where reviewed_by = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

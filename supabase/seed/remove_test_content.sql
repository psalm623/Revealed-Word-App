-- Removes everything added by test_content.sql (it only touches rows with the test IDs).
-- Also delete test-walking-in-faith.pdf and test-power-of-prayer.pdf from Storage > ebooks.
delete from public.devotionals where id between '00000000-0000-4000-8000-000000000101' and '00000000-0000-4000-8000-000000000199';
delete from public.study_outlines where id between '00000000-0000-4000-8000-000000000201' and '00000000-0000-4000-8000-000000000299';
delete from public.ebooks where id between '00000000-0000-4000-8000-000000000301' and '00000000-0000-4000-8000-000000000399'; -- also removes their purchase requests

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bingstack-post-attachments',
  'bingstack-post-attachments',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

create policy "Users can upload their own course post attachments"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'bingstack-post-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can view their own course post attachment records"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'bingstack-post-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can delete their own course post attachments"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'bingstack-post-attachments'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

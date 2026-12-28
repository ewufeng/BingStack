alter table public.post
  add column if not exists deleted_at timestamptz;

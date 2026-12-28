alter table public.post
  add column if not exists edited_at timestamptz;

alter table public.comment
  add column if not exists edited_at timestamptz,
  add column if not exists deleted_at timestamptz;

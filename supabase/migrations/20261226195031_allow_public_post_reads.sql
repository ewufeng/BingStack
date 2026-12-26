revoke all on table public.post from anon;
grant select on table public.post to anon;

create policy "Anyone can view posts"
  on public.post for select
  to anon
  using (true);

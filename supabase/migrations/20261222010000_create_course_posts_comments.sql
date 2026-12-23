create table public.course (
  id bigint primary key,
  code text,
  name text,
);

create table public.post (
  id uuid primary key default gen_random_uuid(),
  course_id bigint not null references public.course (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  content text not null,
  attachment jsonb,
  created_at timestamptz not null default now()
);

create table public.comment (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.post (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  parent_comment_id uuid,
  content text not null,
  created_at timestamptz not null default now(),
  constraint comment_id_post_id_unique unique (id, post_id),
  constraint comment_parent_same_post_fkey
    foreign key (parent_comment_id, post_id)
    references public.comment (id, post_id)
    on delete cascade
);

create index post_course_created_at_idx on public.post (course_id, created_at desc);
create index post_user_id_idx on public.post (user_id);
create index comment_post_created_at_idx on public.comment (post_id, created_at);
create index comment_parent_comment_id_idx on public.comment (parent_comment_id);
create index comment_user_id_idx on public.comment (user_id);

alter table public.course enable row level security;
alter table public.post enable row level security;
alter table public.comment enable row level security;

grant select on public.course to anon, authenticated;
grant select on public.post, public.comment to authenticated;
grant insert, update, delete on public.post, public.comment to authenticated;

create policy "Courses are viewable by everyone"
  on public.course for select
  to anon, authenticated
  using (true);

create policy "Signed-in users can view posts"
  on public.post for select
  to authenticated
  using (true);

create policy "Users can create their own posts"
  on public.post for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own posts"
  on public.post for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own posts"
  on public.post for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own comments"
  on public.comment for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own comments"
  on public.comment for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own comments"
  on public.comment for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{2,24}$'),
  created_at timestamptz not null default now()
);

create unique index profiles_username_lower_unique on public.profiles (lower(username));
alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select, insert, update, delete on public.profiles to service_role;

create policy "Signed-in users can view profiles"
  on public.profiles for select
  to authenticated
  using (true);

with candidate_usernames as (
  select
    id,
    nullif(btrim(raw_user_meta_data ->> 'username'), '') as candidate,
    row_number() over (
      partition by lower(nullif(btrim(raw_user_meta_data ->> 'username'), ''))
      order by created_at, id
    ) as candidate_rank
  from auth.users
), resolved_usernames as (
  select
    id,
    case
      when candidate ~ '^[A-Za-z0-9_]{2,24}$' and candidate_rank = 1 then candidate
      else 'student_' || left(replace(id::text, '-', ''), 12)
    end as username
  from candidate_usernames
)
insert into public.profiles (id, username)
select id, username from resolved_usernames
on conflict (id) do nothing;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text := btrim(new.raw_user_meta_data ->> 'username');
  resolved_username text;
begin
  if requested_username ~ '^[A-Za-z0-9_]{2,24}$'
     and not exists (
       select 1 from public.profiles p where lower(p.username) = lower(requested_username)
     ) then
    resolved_username := requested_username;
  else
    resolved_username := 'student_' || left(replace(new.id::text, '-', ''), 12);
  end if;

  insert into public.profiles (id, username)
  values (new.id, resolved_username)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated;
drop trigger if exists create_profile_after_auth_user_insert on auth.users;
create trigger create_profile_after_auth_user_insert
  after insert on auth.users
  for each row execute function public.create_profile_for_auth_user();

create or replace function public.hook_restrict_binghamton_signup(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  signup_email text := lower(coalesce(event -> 'user' ->> 'email', ''));
  signup_username text := btrim(coalesce(event -> 'user' -> 'user_metadata' ->> 'username', ''));
begin
  if signup_email !~ '^[^[:space:]@]+@binghamton\.edu$' then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403,
      'message', 'Use your @binghamton.edu email address.'
    ));
  end if;

  if signup_username !~ '^[A-Za-z0-9_]{2,24}$' then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 400,
      'message', 'Username must be 2–24 characters: letters, numbers, and underscores.'
    ));
  end if;

  if exists (select 1 from public.profiles p where lower(p.username) = lower(signup_username)) then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 409,
      'message', 'That username is already taken.'
    ));
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.hook_restrict_binghamton_signup(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_restrict_binghamton_signup(jsonb) from public, anon, authenticated;

drop policy if exists "Users can create their own posts" on public.post;
drop policy if exists "Users can update their own posts" on public.post;
drop policy if exists "Users can delete their own posts" on public.post;
drop policy if exists "Users can create their own comments" on public.comment;
drop policy if exists "Users can update their own comments" on public.comment;
drop policy if exists "Users can delete their own comments" on public.comment;
revoke insert, update, delete on public.post, public.comment from anon, authenticated;
grant select, insert, update, delete on public.post, public.comment to service_role;


create schema if not exists private;

create table if not exists private.auth_rate_limits (
  key text primary key,
  window_started_at timestamptz not null,
  attempts integer not null check (attempts > 0)
);

revoke all on schema private from public, anon, authenticated;
revoke all on table private.auth_rate_limits from public, anon, authenticated;

create or replace function public.consume_auth_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  allowed boolean;
begin
  if p_limit < 1 or p_window_seconds < 1 or length(p_key) <> 64 then
    raise exception 'invalid rate limit parameters';
  end if;

  insert into private.auth_rate_limits as limits (key, window_started_at, attempts)
  values (p_key, v_now, 1)
  on conflict (key) do update
    set window_started_at = case
          when limits.window_started_at <= v_now - pg_catalog.make_interval(secs => p_window_seconds) then v_now
          else limits.window_started_at
        end,
        attempts = case
          when limits.window_started_at <= v_now - pg_catalog.make_interval(secs => p_window_seconds) then 1
          else limits.attempts + 1
        end
  returning attempts <= p_limit into allowed;

  return allowed;
end;
$$;

revoke all on function public.consume_auth_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_auth_rate_limit(text, integer, integer)
  to anon, authenticated, service_role;
revoke execute on function public.consume_auth_rate_limit(text, integer, integer)
  from anon, authenticated;
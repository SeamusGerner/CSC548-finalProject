-- Run once on databases created from a schema.sql older than the sign-up trigger
-- (commit 9c06e36). Without it, new accounts get no public.users row and every
-- insert into splits/workouts fails with "violates foreign key constraint".
-- Fresh setups get all of this from schema.sql and don't need it.
-- Safe to re-run.

-- Creates the public.users profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profile rows for accounts created before the trigger existed.
insert into public.users (id, email)
select id, email from auth.users
on conflict (id) do nothing;

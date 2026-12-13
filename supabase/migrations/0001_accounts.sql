-- Mic Mogul player accounts: profiles, cloud saves and achievements.
-- Every row belongs to one player and row level security keeps it private to them.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);

create table if not exists public.cloud_saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slot text not null check (slot ~ '^[A-Za-z0-9_-]{1,64}$'),
  label text not null default '' check (char_length(label) <= 80),
  podcast_name text check (char_length(podcast_name) <= 120),
  week integer check (week >= 0),
  status text check (char_length(status) <= 20),
  save_version integer,
  data text not null check (octet_length(data) <= 8000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

create table if not exists public.player_achievements (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  achievement_id text not null check (achievement_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  career text check (char_length(career) <= 120),
  week integer,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

alter table public.profiles enable row level security;
alter table public.cloud_saves enable row level security;
alter table public.player_achievements enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own saves read" on public.cloud_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "own saves insert" on public.cloud_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own saves update" on public.cloud_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own saves delete" on public.cloud_saves for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own achievements read" on public.player_achievements for select to authenticated using ((select auth.uid()) = user_id);
create policy "own achievements insert" on public.player_achievements for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own achievements update" on public.player_achievements for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- At most 25 cloud save slots per player.
create or replace function public.limit_cloud_saves() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.cloud_saves where user_id = new.user_id) >= 25 then
    raise exception 'Cloud save limit reached (25 slots).';
  end if;
  return new;
end $$;
create trigger cloud_saves_limit before insert on public.cloud_saves for each row execute function public.limit_cloud_saves();

-- A profile row for every new account.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)), 40));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

revoke execute on function public.limit_cloud_saves() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Lets a signed-in player delete their own account (saves and achievements go with it).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

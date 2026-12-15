-- Rezepte-App: Datenbank einrichten
-- So geht's: In Supabase links auf "SQL Editor" -> "New query", diesen ganzen Text einfügen, "Run" drücken.
-- Man kann das Skript gefahrlos mehrmals ausführen (z. B. nach einem Update).
--
-- Regeln:
--   * Wer sich ein Konto erstellt, muss vom Besitzer freigeschaltet werden. Das erste Konto ist der Besitzer.
--   * Rezepte, Geräte und Kategorien sehen alle Freigeschalteten. Jeder darf neue eintragen.
--   * Ändern und löschen darf, wer es eingetragen hat, der Besitzer und alle mit dem Recht "editor".
--   * Favoriten, ausgewählte Geräte und der App-Name gehören jedem selbst.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabellen ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  name text not null,
  role text not null default 'member' check (role in ('owner', 'editor', 'member')),
  approved boolean not null default false,
  devices text[] not null default '{}',
  app_name text not null default 'Rezepte',
  setup_done boolean not null default false,
  last_seen timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.device_types (
  id text primary key,
  name text not null check (length(name) between 1 and 40),
  sort int not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.devices (
  id text primary key,
  type text not null references public.device_types(id) on update cascade,
  name text not null check (length(name) between 1 and 60),
  sort int not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  device text not null,           -- Geräte-ID oder 'gen' für den Tab "Allgemein"
  id text not null,
  name text not null check (length(name) between 1 and 40),
  color text,
  sort int not null default 0,
  setup text,                     -- Standard-Anleitung "So stellst du das Gerät ein" (Zeilen mit | getrennt)
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  primary key (device, id)
);

create table if not exists public.recipes (
  id text primary key,
  device text references public.devices(id) on delete set null,
  cat text,
  gen text,
  title text not null check (length(title) between 1 and 200),
  fn text,
  time int,
  temp text,
  serv int,
  setup text[],
  ing text[] not null default '{}',
  steps text[] not null default '{}',
  img text,
  start boolean not null default false,
  pos int,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  updated_by uuid
);

create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipe_id text not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create table if not exists public.changes (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid,
  user_name text,
  action text,
  recipe_id text,
  title text
);

create table if not exists public.errors (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid default auth.uid(),
  message text check (length(message) <= 600),
  ua text check (length(ua) <= 300),
  page text check (length(page) <= 200)
);

create table if not exists public.meta (
  key text primary key,
  value text
);

-- ---------- Wer darf was? (Hilfsfunktionen) ----------
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved)
$$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved and role in ('owner', 'editor'))
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved and role = 'owner')
$$;

-- ---------- Neues Konto -> Profil anlegen (das allererste Konto wird Besitzer) ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  first_user boolean;
begin
  perform pg_advisory_xact_lock(424242);
  select not exists (select 1 from public.profiles) into first_user;
  insert into public.profiles (id, username, name, role, approved)
  values (
    new.id,
    lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))),
    left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)), 40),
    case when first_user then 'owner' else 'member' end,
    first_user
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Rezepte: Zeitstempel, Ersteller schützen, Änderungen mitschreiben ----------
create or replace function public.recipes_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  new.start := old.start;
  return new;
end $$;

drop trigger if exists recipes_touch on public.recipes;
create trigger recipes_touch before update on public.recipes
  for each row execute function public.recipes_touch();

create or replace function public.recipes_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rid text; rtitle text; who text;
begin
  if tg_op = 'INSERT' and new.start then return null; end if;
  if tg_op = 'DELETE' then rid := old.id; rtitle := old.title; else rid := new.id; rtitle := new.title; end if;
  select name into who from public.profiles where id = auth.uid();
  insert into public.changes (user_id, user_name, action, recipe_id, title)
  values (auth.uid(), who, case tg_op when 'INSERT' then 'neu' when 'UPDATE' then 'geändert' else 'gelöscht' end, rid, rtitle);
  delete from public.changes where id < (select coalesce(max(id), 0) - 500 from public.changes);
  return null;
end $$;

drop trigger if exists recipes_log on public.recipes;
create trigger recipes_log after insert or update or delete on public.recipes
  for each row execute function public.recipes_log();

-- ---------- Zugriffsregeln (Row Level Security) ----------
alter table public.profiles enable row level security;
alter table public.device_types enable row level security;
alter table public.devices enable row level security;
alter table public.categories enable row level security;
alter table public.recipes enable row level security;
alter table public.favorites enable row level security;
alter table public.changes enable row level security;
alter table public.errors enable row level security;
alter table public.meta enable row level security;

-- alte Regeln entfernen, damit das Skript mehrfach laufen kann
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('profiles', 'device_types', 'devices', 'categories', 'recipes', 'favorites', 'changes', 'errors', 'meta')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Profile: jeder sieht sich selbst, Freigeschaltete sehen alle. Ändern nur das eigene, und nur bestimmte Felder.
create policy "profiles lesen" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_member());
create policy "profiles selbst ändern" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, devices, app_name, setup_done, last_seen) on public.profiles to authenticated;

-- Geräte-Arten, Geräte, Kategorien, Rezepte: gleiche Regeln
do $$
declare t text;
begin
  foreach t in array array['device_types', 'devices', 'categories', 'recipes'] loop
    execute format('create policy "lesen" on public.%I for select to authenticated using (public.is_member())', t);
    execute format('create policy "eintragen" on public.%I for insert to authenticated with check (public.is_member() and created_by = auth.uid())', t);
    execute format('create policy "ändern" on public.%I for update to authenticated using (public.is_editor() or (public.is_member() and created_by = auth.uid()))', t);
    execute format('create policy "löschen" on public.%I for delete to authenticated using (public.is_editor() or (public.is_member() and created_by = auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- Favoriten: nur die eigenen (der Besitzer darf sie für "So sieht es ..." lesen)
create policy "favoriten lesen" on public.favorites for select to authenticated
  using (user_id = auth.uid() or public.is_owner());
create policy "favoriten setzen" on public.favorites for insert to authenticated
  with check (user_id = auth.uid() and public.is_member());
create policy "favoriten entfernen" on public.favorites for delete to authenticated
  using (user_id = auth.uid());
revoke all on public.favorites from anon;

-- Änderungs-Liste und Fehlermeldungen: nur der Besitzer liest
create policy "änderungen lesen" on public.changes for select to authenticated using (public.is_owner());
revoke all on public.changes from anon;
revoke insert, update, delete on public.changes from authenticated;

create policy "fehler melden" on public.errors for insert to authenticated
  with check (public.is_member() and user_id = auth.uid());
create policy "fehler lesen" on public.errors for select to authenticated using (public.is_owner());
create policy "fehler löschen" on public.errors for delete to authenticated using (public.is_owner());
revoke all on public.errors from anon;

create policy "meta lesen" on public.meta for select to authenticated using (public.is_member());
create policy "meta schreiben" on public.meta for insert to authenticated with check (public.is_owner());
create policy "meta ändern" on public.meta for update to authenticated using (public.is_owner());
revoke all on public.meta from anon;

-- ---------- Nur für den Besitzer ----------
create or replace function public.set_member(uid uuid, ok boolean, new_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Nur der Besitzer darf das.'; end if;
  if uid = auth.uid() then raise exception 'Das eigene Konto kann man hier nicht ändern.'; end if;
  if new_role not in ('editor', 'member') then raise exception 'Unbekanntes Recht.'; end if;
  update public.profiles set approved = ok, role = new_role where id = uid;
end $$;

create or replace function public.remove_member(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Nur der Besitzer darf das.'; end if;
  if uid = auth.uid() then raise exception 'Das eigene Konto kann man nicht löschen.'; end if;
  delete from auth.users where id = uid;
end $$;

create or replace function public.set_password(uid uuid, pw text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_owner() then raise exception 'Nur der Besitzer darf das.'; end if;
  if length(pw) < 6 then raise exception 'Das Passwort braucht mindestens 6 Zeichen.'; end if;
  update auth.users set encrypted_password = extensions.crypt(pw, extensions.gen_salt('bf')), updated_at = now() where id = uid;
end $$;

revoke execute on function public.set_member(uuid, boolean, text) from public, anon;
revoke execute on function public.remove_member(uuid) from public, anon;
revoke execute on function public.set_password(uuid, text) from public, anon;
grant execute on function public.set_member(uuid, boolean, text) to authenticated;
grant execute on function public.remove_member(uuid) to authenticated;
grant execute on function public.set_password(uuid, text) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.recipes_log() from public, anon, authenticated;

-- ---------- Fotos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Rezeptfotos hochladen" on storage.objects;
create policy "Rezeptfotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.is_member());

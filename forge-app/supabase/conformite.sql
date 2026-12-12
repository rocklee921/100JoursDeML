-- SOUL LEVELING : signaler, bloquer, pseudos corrects et effacement complet (exigés par l'App Store).
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Peut être relancé sans risque.

-- ---------- Bloquer un joueur ----------
create table if not exists public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
alter table public.blocks enable row level security;
drop policy if exists "voir ses blocages" on public.blocks;
create policy "voir ses blocages" on public.blocks for select to authenticated using (blocker = auth.uid());
drop policy if exists "bloquer" on public.blocks;
create policy "bloquer" on public.blocks for insert to authenticated with check (blocker = auth.uid());
drop policy if exists "débloquer" on public.blocks;
create policy "débloquer" on public.blocks for delete to authenticated using (blocker = auth.uid());
grant select, insert, delete on public.blocks to authenticated;

-- Bloquer retire aussi l'amitié ou la demande en cours.
create or replace function public.on_block() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.friendships
   where (requester = new.blocker and addressee = new.blocked) or (requester = new.blocked and addressee = new.blocker);
  return new;
end $$;
revoke all on function public.on_block() from public, anon, authenticated;
drop trigger if exists blocks_cut on public.blocks;
create trigger blocks_cut after insert on public.blocks for each row execute function public.on_block();

-- Vrai si l'un des deux a bloqué l'autre. Ne répond que pour ses propres liens.
create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() in (a, b) and exists (
    select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
revoke all on function public.is_blocked(uuid, uuid) from public, anon;
grant execute on function public.is_blocked(uuid, uuid) to authenticated;

drop policy if exists "demander en ami" on public.friendships;
create policy "demander en ami" on public.friendships for insert to authenticated
  with check (requester = auth.uid() and status = 'pending' and not public.is_blocked(requester, addressee));

-- ---------- Signaler un joueur ----------
-- Lecture réservée à l'équipe : Supabase > Table Editor > reports. À regarder chaque jour.
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid references public.profiles (id) on delete set null,
  reported uuid references public.profiles (id) on delete set null,
  reason text not null check (reason in ('pseudo', 'avatar', 'harcelement', 'autre')),
  username text not null check (char_length(username) <= 20),
  display_name text not null default '' check (char_length(display_name) <= 24),
  avatar text check (avatar is null or char_length(avatar) <= 500),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists "signaler" on public.reports;
create policy "signaler" on public.reports for insert to authenticated with check (reporter = auth.uid() and reported <> auth.uid() and not handled);
revoke all on public.reports from anon, authenticated;
grant insert on public.reports to authenticated;

-- ---------- Pseudos et prénoms corrects ----------
-- Même liste que badName() dans conformite.js.
create or replace function public.bad_name(n text) returns boolean language plpgsql immutable set search_path = '' as $$
declare t text;
begin
  t := translate(lower(coalesce(n, '')), 'àáâäãéèêëíìîïóòôöõúùûüçñ01!34@5$', 'aaaaaeeeeiiiiooooouuuucnoiieaass');
  return regexp_replace(t, '[^a-z]', '', 'g') ~
      'connard|connasse|salope(?!tte)|encule|niquetam|niktam|niketam|filsdepute|bougnoul|bamboula|youpin|negresse|sousrace|hitler|pedophil|violeur|fuck|nigger|nigga|whore|bitch|faggot'
    or regexp_split_to_array(t, '[^a-z]+') && array['nazi','pute','putain','pd','fdp','ntm','negro','bite','batard','pedo','isis','daesh','porn','porno'];
end $$;
create or replace function public.guard_names() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' and public.bad_name(new.username) then raise exception 'pseudo interdit'; end if;
  if public.bad_name(new.display_name) then new.display_name := new.username; end if;
  return new;
end $$;
drop trigger if exists profiles_names on public.profiles;
create trigger profiles_names before insert or update on public.profiles for each row execute function public.guard_names();

-- ---------- Suppression de compte : le joueur peut effacer ses images de chasseur ----------
drop policy if exists "voir ses images" on storage.objects;
create policy "voir ses images" on storage.objects for select to authenticated
  using (bucket_id = 'heroes' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "effacer ses images" on storage.objects;
create policy "effacer ses images" on storage.objects for delete to authenticated
  using (bucket_id = 'heroes' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';

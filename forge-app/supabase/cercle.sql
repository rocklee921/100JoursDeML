-- SOUL LEVELING : le Cercle (souhaits entre proches, goûts) et les Guildes (avancées, défis, rendez-vous).
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Peut être relancé sans risque.
-- À lancer après schema.sql et conformite.sql.
-- Principe : aucune table n'est lisible directement. Tout passe par les fonctions sl_*, qui vérifient les droits.

-- ---------- Tables ----------
-- Préférences : goûts, qui peut les lire, qui peut envoyer un souhait.
create table if not exists public.social_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tastes jsonb not null default '{}' check (pg_column_size(tastes) < 6000),
  share_tastes text not null default 'none' check (share_tastes in ('none', 'close', 'friends')),
  wishes_from text not null default 'friends' check (wishes_from in ('none', 'close', 'friends')),
  updated_at timestamptz not null default now()
);
-- Ce que l'ami est pour moi (visible par moi seul).
create table if not exists public.circle (
  owner uuid not null references public.profiles (id) on delete cascade,
  member uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('couple', 'famille', 'fratrie', 'ami')),
  primary key (owner, member)
);
create table if not exists public.wishes (
  id bigint generated always as identity primary key,
  sender uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  theme text not null check (theme ~ '^[a-z]{3,16}$'),
  note text not null default '' check (char_length(note) <= 140),
  status text not null default 'pending' check (status in ('pending', 'active', 'done', 'declined', 'stopped')),
  share boolean not null default false,
  steps int not null default 0 check (steps between 0 and 7),
  last_day date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender <> receiver)
);
create index if not exists wishes_receiver on public.wishes (receiver, status);
create index if not exists wishes_sender on public.wishes (sender, receiver);

create table if not exists public.guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 24),
  motto text not null default '' check (char_length(motto) <= 80),
  emblem text not null default 'shield' check (emblem ~ '^[a-z]{3,12}$'),
  open boolean not null default false,
  code text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists public.guild_members (
  guild uuid not null references public.guilds (id) on delete cascade,
  member uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('chief', 'member')),
  status text not null default 'active' check (status in ('pending', 'active', 'banned')),
  share boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (guild, member)
);
create index if not exists guild_members_member on public.guild_members (member);
create table if not exists public.guild_feats (
  id bigint generated always as identity primary key,
  guild uuid not null,
  member uuid not null,
  kind text not null check (kind in ('level', 'rank', 'streak', 'challenge')),
  value text not null check (char_length(value) <= 40),
  created_at timestamptz not null default now(),
  foreign key (guild, member) references public.guild_members (guild, member) on delete cascade,
  unique (guild, member, kind, value)
);
create table if not exists public.guild_kudos (
  feat bigint not null references public.guild_feats (id) on delete cascade,
  member uuid not null references public.profiles (id) on delete cascade,
  primary key (feat, member)
);
create table if not exists public.guild_challenges (
  id bigint generated always as identity primary key,
  guild uuid not null references public.guilds (id) on delete cascade,
  author uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('together', 'each', 'event')),
  theme text not null check (theme ~ '^[a-z]{3,16}$'),
  title text not null check (char_length(title) between 3 and 48),
  goal int not null check (goal between 1 and 500),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists guild_challenges_guild on public.guild_challenges (guild, ends_at);
create table if not exists public.guild_steps (
  challenge bigint not null references public.guild_challenges (id) on delete cascade,
  member uuid not null references public.profiles (id) on delete cascade,
  n int not null default 0 check (n between 0 and 500),
  last_day date,
  primary key (challenge, member)
);

do $$ declare t text; begin
  foreach t in array array['social_prefs','circle','wishes','guilds','guild_members','guild_feats','guild_kudos','guild_challenges','guild_steps'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------- Aides internes (jamais appelables depuis l'appli) ----------
create or replace function public.slx_me() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'Connecte-toi d''abord.'; end if;
  return auth.uid();
end $$;
create or replace function public.slx_blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
create or replace function public.slx_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friendships where status = 'accepted' and ((requester = a and addressee = b) or (requester = b and addressee = a)))
    and not public.slx_blocked(a, b);
$$;
-- « viewer » a-t-il le niveau d'accès demandé chez « who » ? Les proches = couple, famille, frères et sœurs, choisis par « who ».
create or replace function public.slx_allowed(who uuid, viewer uuid, lvl text) returns boolean language sql stable security definer set search_path = '' as $$
  select public.slx_friends(who, viewer) and (lvl = 'friends' or (lvl = 'close' and exists (
    select 1 from public.circle where owner = who and member = viewer and kind <> 'ami')));
$$;
-- Mots insultants : mot par mot, pour ne pas bloquer une phrase normale.
create or replace function public.slx_bad_text(t text) returns boolean language sql immutable set search_path = '' as $$
  select exists (select 1 from regexp_split_to_table(coalesce(t, ''), '[\s,.;:?!''’()-]+') w where public.bad_name(w))
    or lower(coalesce(t, '')) ~ '\mni(qu|k)e?r? ta (m|r)';
$$;
create or replace function public.slx_clean(t text, n int) returns text language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g')), n));
$$;
create or replace function public.slx_day(d date) returns date language plpgsql stable set search_path = '' as $$
begin
  if d is null or abs(d - (now() at time zone 'utc')::date) > 1 then raise exception 'Vérifie la date de ton téléphone.'; end if;
  return d;
end $$;
create or replace function public.slx_role(g uuid, u uuid) returns text language sql stable security definer set search_path = '' as $$
  select role from public.guild_members where guild = g and member = u and status = 'active';
$$;

-- Plus amis (ou bloqués) : souhaits et lien de proche disparaissent.
create or replace function public.slx_unlink() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.wishes where (sender = old.requester and receiver = old.addressee) or (sender = old.addressee and receiver = old.requester);
  delete from public.circle where (owner = old.requester and member = old.addressee) or (owner = old.addressee and member = old.requester);
  return old;
end $$;
drop trigger if exists friendships_unlink on public.friendships;
create trigger friendships_unlink after delete on public.friendships for each row execute function public.slx_unlink();

-- Le chef part ou supprime son compte : le plus ancien membre prend la suite ; guilde vide : supprimée.
create or replace function public.slx_heir() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'chief' and exists (select 1 from public.guilds where id = old.guild) then
    update public.guild_members set role = 'chief' where guild = old.guild and member = (
      select member from public.guild_members where guild = old.guild and status = 'active' order by joined_at, member limit 1);
    if not found then delete from public.guilds where id = old.guild; end if;
  end if;
  return old;
end $$;
drop trigger if exists guild_members_heir on public.guild_members;
create trigger guild_members_heir after delete on public.guild_members for each row execute function public.slx_heir();

-- ---------- Cercle ----------
create or replace function public.sl_social() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  return jsonb_build_object(
    'prefs', (select jsonb_build_object('tastes', tastes, 'share_tastes', share_tastes, 'wishes_from', wishes_from) from public.social_prefs where user_id = me),
    'kinds', coalesce((select jsonb_object_agg(member, kind) from public.circle where owner = me), '{}'),
    'received', coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'theme', w.theme, 'note', w.note, 'status', w.status, 'share', w.share, 'steps', w.steps, 'last_day', w.last_day,
        'from', w.sender, 'name', coalesce(nullif(p.display_name, ''), p.username), 'username', p.username) order by w.id desc)
      from public.wishes w join public.profiles p on p.id = w.sender
      where w.receiver = me and w.status in ('pending', 'active') and not public.slx_blocked(me, w.sender)), '[]'),
    -- L'expéditeur ne voit l'avancée que si l'autre l'a accepté. Un arrêt et une fin non partagée se ressemblent : pas de reproche possible.
    'sent', coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('id', w.id, 'theme', w.theme, 'to', w.receiver, 'name', coalesce(nullif(p.display_name, ''), p.username),
        'status', case when w.status = 'stopped' or (w.status = 'done' and not w.share) then 'ended' else w.status end,
        'steps', case when w.share and w.status in ('active', 'done') then w.steps end) j
      from public.wishes w join public.profiles p on p.id = w.receiver
      where w.sender = me and (w.status in ('pending', 'active') or w.updated_at > now() - interval '14 days') order by w.id desc limit 20) x), '[]'),
    'guilds', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'emblem', g.emblem, 'open', g.open, 'status', m.status, 'role', m.role,
        'members', (select count(*) from public.guild_members x where x.guild = g.id and x.status = 'active'),
        'asks', case when m.role = 'chief' then (select count(*) from public.guild_members x where x.guild = g.id and x.status = 'pending') else 0 end,
        'live', (select count(*) from public.guild_challenges c where c.guild = g.id and c.ends_at > now())) order by m.joined_at)
      from public.guild_members m join public.guilds g on g.id = m.guild where m.member = me and m.status <> 'banned'), '[]'));
end $$;

create or replace function public.sl_prefs(p_tastes jsonb, p_share text, p_wishes text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  insert into public.social_prefs (user_id, tastes, share_tastes, wishes_from) values (me, coalesce(p_tastes, '{}'), p_share, p_wishes)
  on conflict (user_id) do update set tastes = excluded.tastes, share_tastes = excluded.share_tastes, wishes_from = excluded.wishes_from, updated_at = now();
end $$;

create or replace function public.sl_kind(p_member uuid, p_kind text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  if not public.slx_friends(me, p_member) then raise exception 'Vous n''êtes pas amis.'; end if;
  insert into public.circle values (me, p_member, p_kind) on conflict (owner, member) do update set kind = excluded.kind;
end $$;

-- Goûts d'un ami, seulement s'il les partage avec moi.
create or replace function public.sl_tastes(p_member uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  return (select tastes from public.social_prefs where user_id = p_member and public.slx_allowed(p_member, me, share_tastes));
end $$;

create or replace function public.sl_wish(p_to uuid, p_theme text, p_note text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); t text := public.slx_clean(p_note, 140);
begin
  perform pg_advisory_xact_lock(hashtextextended('wish' || me::text, 0));
  if not public.slx_friends(me, p_to) then raise exception 'Vous n''êtes pas amis.'; end if;
  if not public.slx_allowed(p_to, me, coalesce((select wishes_from from public.social_prefs where user_id = p_to), 'friends')) then raise exception 'Cette personne ne reçoit pas de souhaits pour le moment.'; end if;
  if public.slx_bad_text(t) then raise exception 'Le Système refuse ce message. Reformule-le avec bienveillance.'; end if;
  if exists (select 1 from public.wishes where sender = me and receiver = p_to and status = 'pending') then raise exception 'Ton dernier souhait attend encore sa réponse.'; end if;
  if (select count(*) from public.wishes where sender = me and receiver = p_to and status = 'active') >= 2 then raise exception 'Deux souhaits sont déjà en cours. Laisse-lui le temps.'; end if;
  -- Refusé ou arrêté : pas de relance sur le même thème pendant 30 jours.
  if exists (select 1 from public.wishes where sender = me and receiver = p_to and theme = p_theme and status in ('declined', 'stopped') and updated_at > now() - interval '30 days') then
    raise exception 'Ce thème n''est pas disponible pour le moment. Choisis-en un autre.'; end if;
  if (select count(*) from public.wishes where sender = me and created_at > now() - interval '1 day') >= 5 then raise exception 'Cinq souhaits par jour, pas plus.'; end if;
  insert into public.wishes (sender, receiver, theme, note) values (me, p_to, p_theme, t);
end $$;

-- accept / decline / stop / share : celui qui reçoit. cancel : celui qui envoie, tant que c'est en attente.
create or replace function public.sl_wish_answer(p_id bigint, p_do text, p_share boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  if p_do = 'cancel' then delete from public.wishes where id = p_id and sender = me and status = 'pending';
  elsif p_do in ('accept', 'decline') then
    update public.wishes set status = case p_do when 'accept' then 'active' else 'declined' end, share = (p_do = 'accept' and coalesce(p_share, false)), updated_at = now()
     where id = p_id and receiver = me and status = 'pending';
  elsif p_do = 'stop' then update public.wishes set status = 'stopped', updated_at = now() where id = p_id and receiver = me and status = 'active';
  elsif p_do = 'share' then update public.wishes set share = coalesce(p_share, false) where id = p_id and receiver = me and status = 'active';
  else raise exception 'Action inconnue.'; end if;
  if not found then raise exception 'Ce souhait n''est plus disponible.'; end if;
end $$;

create or replace function public.sl_wish_step(p_id bigint, p_day date) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); d date := public.slx_day(p_day); v int;
begin
  update public.wishes set steps = steps + 1, last_day = d, status = case when steps + 1 >= 7 then 'done' else 'active' end, updated_at = now()
   where id = p_id and receiver = me and status = 'active' and (last_day is null or last_day < d) returning steps into v;
  if v is null then raise exception 'Déjà fait aujourd''hui.'; end if;
  return v;
end $$;

-- ---------- Guildes ----------
create or replace function public.sl_guild_save(p_id uuid, p_name text, p_motto text, p_emblem text, p_open boolean) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); nm text := public.slx_clean(p_name, 24); mt text := public.slx_clean(p_motto, 80); g uuid; c text;
begin
  if char_length(nm) < 3 then raise exception 'Il faut un nom d''au moins 3 lettres.'; end if;
  if public.slx_bad_text(nm) or public.bad_name(nm) or public.slx_bad_text(mt) then raise exception 'Ce nom ou cette devise n''est pas autorisé.'; end if;
  if p_id is not null then
    if public.slx_role(p_id, me) is distinct from 'chief' then raise exception 'Réservé au chef de guilde.'; end if;
    update public.guilds set name = nm, motto = mt, emblem = p_emblem, open = p_open where id = p_id;
    return p_id;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('guild' || me::text, 0));
  if (select count(*) from public.guild_members where member = me and status <> 'banned') >= 5 then raise exception 'Cinq guildes au maximum.'; end if;
  loop
    c := upper(translate(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8), '01', 'xy'));
    exit when not exists (select 1 from public.guilds where code = c);
  end loop;
  insert into public.guilds (name, motto, emblem, open, code) values (nm, mt, p_emblem, p_open, c) returning id into g;
  insert into public.guild_members (guild, member, role, status, share) values (g, me, 'chief', 'active', false);
  return g;
end $$;

-- Guildes publiques : nom, devise et nombre de membres seulement.
create or replace function public.sl_guild_find(p_q text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  return coalesce((select jsonb_agg(x.j) from (
    select jsonb_build_object('id', g.id, 'name', g.name, 'motto', g.motto, 'emblem', g.emblem, 'members', count(*)) j
    from public.guilds g join public.guild_members m on m.guild = g.id and m.status = 'active'
    where g.open and strpos(lower(g.name), lower(public.slx_clean(p_q, 24))) > 0
      and not exists (select 1 from public.guild_members x where x.guild = g.id and (x.member = me or (x.role = 'chief' and public.slx_blocked(me, x.member))))
    group by g.id having count(*) < 30 order by count(*) desc, g.created_at desc limit 20) x), '[]');
end $$;

-- Publique : entrée directe. Privée : il faut le code, puis l'accord du chef.
create or replace function public.sl_guild_join(p_id uuid, p_code text) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); g public.guilds; st text;
begin
  perform pg_advisory_xact_lock(hashtextextended('guild' || me::text, 0));
  if p_code is not null then select * into g from public.guilds where code = upper(btrim(p_code));
  else select * into g from public.guilds where id = p_id and open; end if;
  if g.id is null or exists (select 1 from public.guild_members where guild = g.id and ((member = me and status = 'banned') or (role = 'chief' and public.slx_blocked(me, member)))) then raise exception 'Guilde introuvable.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('room' || g.id::text, 0));
  select status into st from public.guild_members where guild = g.id and member = me;
  if st is not null then return st; end if;
  if (select count(*) from public.guild_members where member = me and status <> 'banned') >= 5 then raise exception 'Cinq guildes au maximum.'; end if;
  if (select count(*) from public.guild_members where guild = g.id and status <> 'banned') >= 30 then raise exception 'Cette guilde est complète.'; end if;
  st := case when g.open then 'active' else 'pending' end;
  insert into public.guild_members (guild, member, status) values (g.id, me, st);
  return st;
end $$;

-- yes / no / kick / chief : réservé au chef.
create or replace function public.sl_guild_member(p_guild uuid, p_member uuid, p_do text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  if public.slx_role(p_guild, me) is distinct from 'chief' or p_member = me then raise exception 'Réservé au chef de guilde.'; end if;
  if p_do = 'yes' then update public.guild_members set status = 'active', joined_at = now() where guild = p_guild and member = p_member and status = 'pending';
  elsif p_do = 'no' then delete from public.guild_members where guild = p_guild and member = p_member and status = 'pending';
  elsif p_do = 'kick' then
    update public.guild_members set status = 'banned', share = false where guild = p_guild and member = p_member and status = 'active';
    delete from public.guild_feats where guild = p_guild and member = p_member;
    delete from public.guild_steps s using public.guild_challenges c where c.id = s.challenge and c.guild = p_guild and s.member = p_member;
  elsif p_do = 'chief' then
    if public.slx_role(p_guild, p_member) is null then raise exception 'Membre introuvable.'; end if;
    update public.guild_members set role = case when member = p_member then 'chief' else 'member' end where guild = p_guild and member in (me, p_member);
  else raise exception 'Action inconnue.'; end if;
end $$;

create or replace function public.sl_guild_leave(p_guild uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  delete from public.guild_steps s using public.guild_challenges c where c.id = s.challenge and c.guild = p_guild and s.member = me;
  delete from public.guild_members where guild = p_guild and member = me and status <> 'banned';
end $$;
create or replace function public.sl_guild_delete(p_guild uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.slx_role(p_guild, public.slx_me()) is distinct from 'chief' then raise exception 'Réservé au chef de guilde.'; end if;
  delete from public.guilds where id = p_guild;
end $$;
-- Montrer ou cacher mon avancée dans cette guilde. Cacher efface aussi mes exploits déjà affichés.
create or replace function public.sl_guild_share(p_guild uuid, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  update public.guild_members set share = coalesce(p_on, false) where guild = p_guild and member = me and status = 'active';
  if p_on is not true then delete from public.guild_feats where guild = p_guild and member = me; end if;
end $$;

create or replace function public.sl_guild(p_guild uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.slx_me(); r text := public.slx_role(p_guild, me);
begin
  if r is null then raise exception 'Guilde introuvable.'; end if;
  return (select jsonb_build_object('id', g.id, 'name', g.name, 'motto', g.motto, 'emblem', g.emblem, 'open', g.open, 'code', g.code, 'role', r,
    'share', (select share from public.guild_members where guild = g.id and member = me),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'avatar', p.avatar, 'role', m.role, 'share', m.share)
        || case when m.share or p.id = me then jsonb_build_object('level', p.level, 'rank', p.rank, 'streak', p.streak, 'xp', p.xp) else '{}'::jsonb end
        order by (m.share or p.id = me) desc, case when m.share or p.id = me then p.xp end desc nulls last, p.username)
      from public.guild_members m join public.profiles p on p.id = m.member where m.guild = g.id and m.status = 'active' and not public.slx_blocked(me, p.id)), '[]'),
    'asks', case when r = 'chief' then coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'avatar', p.avatar))
      from public.guild_members m join public.profiles p on p.id = m.member where m.guild = g.id and m.status = 'pending' and not public.slx_blocked(me, p.id)), '[]') else '[]'::jsonb end,
    'feats', coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('id', f.id, 'member', f.member, 'kind', f.kind, 'value', f.value, 'at', f.created_at,
        'kudos', (select count(*) from public.guild_kudos k where k.feat = f.id), 'mine', exists (select 1 from public.guild_kudos k where k.feat = f.id and k.member = me)) j
      from public.guild_feats f where f.guild = g.id and not public.slx_blocked(me, f.member) order by f.id desc limit 20) x), '[]'),
    'challenges', coalesce((select jsonb_agg(x.j) from (select jsonb_build_object('id', c.id, 'kind', c.kind, 'theme', c.theme, 'title', c.title, 'goal', c.goal, 'starts_at', c.starts_at, 'ends_at', c.ends_at, 'author', c.author,
        'total', (select coalesce(sum(s.n), 0) from public.guild_steps s where s.challenge = c.id),
        'steps', coalesce((select jsonb_agg(jsonb_build_object('member', s.member, 'n', s.n, 'last_day', s.last_day) order by s.n desc) from public.guild_steps s where s.challenge = c.id and not public.slx_blocked(me, s.member)), '[]')) j
      from public.guild_challenges c where c.guild = g.id and c.ends_at > now() - interval '7 days' order by c.ends_at < now(), c.ends_at limit 12) x), '[]'))
    from public.guilds g where g.id = p_guild);
end $$;

-- Exploit publié dans toutes les guildes où je montre mon avancée. Jamais le nom d'une quête.
create or replace function public.sl_feat(p_kind text, p_value text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  if not coalesce(case p_kind when 'level' then p_value ~ '^[0-9]{1,4}$' when 'streak' then p_value ~ '^[0-9]{1,5}$' when 'rank' then p_value ~ '^[EDCBAS]$' end, false) then raise exception 'Exploit inconnu.'; end if;
  delete from public.guild_feats where member = me and created_at < now() - interval '90 days';
  insert into public.guild_feats (guild, member, kind, value) select guild, me, p_kind, p_value from public.guild_members where member = me and status = 'active' and share
  on conflict do nothing;
end $$;
create or replace function public.sl_kudo(p_feat bigint) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  if not exists (select 1 from public.guild_feats f where f.id = p_feat and f.member <> me and public.slx_role(f.guild, me) is not null and not public.slx_blocked(me, f.member)) then raise exception 'Exploit introuvable.'; end if;
  delete from public.guild_kudos where feat = p_feat and member = me;
  if not found then insert into public.guild_kudos values (p_feat, me) on conflict do nothing; end if;
end $$;

create or replace function public.sl_challenge(p_guild uuid, p_kind text, p_theme text, p_title text, p_goal int, p_start timestamptz, p_days int) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); t text := public.slx_clean(p_title, 48); s timestamptz := case when p_kind = 'event' then p_start else now() end;
begin
  if public.slx_role(p_guild, me) is null then raise exception 'Guilde introuvable.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('room' || p_guild::text, 0));
  if char_length(t) < 3 then raise exception 'Donne un titre à ce défi.'; end if;
  if public.slx_bad_text(t) then raise exception 'Ce titre n''est pas autorisé.'; end if;
  if p_kind = 'event' and (s is null or s < now() - interval '5 minutes' or s > now() + interval '90 days') then raise exception 'Choisis une date dans les 3 prochains mois.'; end if;
  if p_kind <> 'event' and (p_days is null or p_days not between 3 and 60) then raise exception 'Un défi dure de 3 à 60 jours.'; end if;
  if (select count(*) from public.guild_challenges where guild = p_guild and ends_at > now()) >= 6 then raise exception 'Six défis en cours au maximum.'; end if;
  insert into public.guild_challenges (guild, author, kind, theme, title, goal, starts_at, ends_at)
  values (p_guild, me, p_kind, p_theme, t, case when p_kind = 'event' then 1 else p_goal end, s, s + case when p_kind = 'event' then interval '1 day' else make_interval(days => p_days) end);
end $$;
-- Rendez-vous : « Je viens » (n = 0), puis « J'y étais » une fois l'heure passée (n = 1). Défis : un pas par jour.
create or replace function public.sl_challenge_step(p_id bigint, p_day date) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); c public.guild_challenges; d date := public.slx_day(p_day); v int; total int;
begin
  select * into c from public.guild_challenges where id = p_id and ends_at > now() for update;
  if c.id is null or public.slx_role(c.guild, me) is null then raise exception 'Ce défi est terminé.'; end if;
  if c.kind = 'event' then
    if now() < c.starts_at then
      delete from public.guild_steps where challenge = c.id and member = me;
      if not found then insert into public.guild_steps (challenge, member, n) values (c.id, me, 0); end if;
      return 0;
    end if;
    insert into public.guild_steps as gs (challenge, member, n, last_day) values (c.id, me, 1, d)
      on conflict (challenge, member) do update set n = 1, last_day = excluded.last_day where gs.n = 0 returning n into v;
  else
    select coalesce(sum(n), 0) into total from public.guild_steps where challenge = c.id and (c.kind = 'together' or member = me);
    if total >= c.goal then raise exception 'Objectif déjà atteint.'; end if;
    insert into public.guild_steps as gs (challenge, member, n, last_day) values (c.id, me, 1, d)
      on conflict (challenge, member) do update set n = gs.n + 1, last_day = excluded.last_day where gs.last_day < excluded.last_day returning n into v;
    if v is not null and total + 1 >= c.goal then
      insert into public.guild_feats (guild, member, kind, value)
        select c.guild, s.member, 'challenge', left(c.title, 40) from public.guild_steps s join public.guild_members m on m.guild = c.guild and m.member = s.member and m.status = 'active' and m.share
        where s.challenge = c.id and (c.kind = 'together' or s.member = me) on conflict do nothing;
    end if;
  end if;
  if v is null then raise exception 'Déjà fait aujourd''hui.'; end if;
  return v;
end $$;
create or replace function public.sl_challenge_delete(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me();
begin
  delete from public.guild_challenges c where c.id = p_id and (public.slx_role(c.guild, me) = 'chief' or (c.author = me and public.slx_role(c.guild, me) is not null));
  if not found then raise exception 'Réservé à l''auteur du défi et au chef de guilde.'; end if;
end $$;

-- ---------- Signalements : souhait ou guilde, avec une copie du texte ----------
alter table public.reports add column if not exists detail text not null default '' check (char_length(detail) <= 300);
create or replace function public.sl_report(p_wish bigint, p_guild uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.slx_me(); who uuid; d text;
begin
  if p_wish is not null then select sender, 'Souhait (' || theme || ') : ' || note into who, d from public.wishes where id = p_wish and receiver = me;
  else
    select m.member, 'Guilde « ' || g.name || ' » : ' || g.motto || coalesce(' / défis : ' || (select string_agg(title, ', ') from public.guild_challenges where guild = g.id), '') into who, d
    from public.guilds g join public.guild_members m on m.guild = g.id and m.role = 'chief'
    where g.id = p_guild and (g.open or exists (select 1 from public.guild_members x where x.guild = g.id and x.member = me and x.status = 'active'));
  end if;
  if who is null or who = me then raise exception 'Signalement impossible.'; end if;
  if (select count(*) from public.reports where reporter = me and created_at > now() - interval '1 day') >= 20 then raise exception 'Trop de signalements aujourd''hui.'; end if;
  insert into public.reports (reporter, reported, reason, username, display_name, detail)
    select me, p.id, case when p_wish is null then 'autre' else 'harcelement' end, p.username, p.display_name, left(d, 300) from public.profiles p where p.id = who;
end $$;

-- ---------- Droits : seules les fonctions sl_* sont appelables, et seulement avec un compte ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname ~ '^slx?_' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname ~ '^sl_' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

notify pgrst, 'reload schema';

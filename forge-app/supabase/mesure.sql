-- SOUL LEVELING — mesure anonyme des usages (mesure.js).
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Peut être relancé sans risque.
-- L'appli peut seulement AJOUTER des lignes : personne ne peut les lire depuis l'appli, seulement toi dans Supabase.

-- ---------- Événements ----------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  device uuid not null,
  name text not null check (name in ('install', 'open', 'day_end', 'onboarding_done', 'level', 'tab', 'tool', 'plan_add', 'ask_answer', 'paywall_view', 'unlock_all')),
  day int not null default 0 check (day between 0 and 100000),
  level int not null default 0 check (level between 0 and 1000),
  props jsonb not null default '{}' check (pg_column_size(props) < 2000),
  at timestamptz not null default now(),
  received_at timestamptz not null default now()
);
create index if not exists events_device_at on public.events (device, at);
create index if not exists events_name_at on public.events (name, at);

alter table public.events enable row level security;
drop policy if exists "ajouter un événement" on public.events;
create policy "ajouter un événement" on public.events for insert to anon, authenticated
  with check (at > now() - interval '30 days' and at < now() + interval '1 day');
revoke select, update, delete on public.events from anon, authenticated;
grant insert on public.events to anon, authenticated;

-- ---------- Retour des joueurs : J1, J7, J30 (par semaine d'installation) ----------
create or replace view public.mesure_retour as
with first as (
  select device, min(at)::date as d0 from public.events where name in ('install', 'open') group by device
), seen as (
  select distinct e.device, e.at::date - f.d0 as n from public.events e join first f using (device)
)
select date_trunc('week', f.d0)::date as semaine,
  count(*) as installations,
  round(100.0 * count(*) filter (where exists (select 1 from seen s where s.device = f.device and s.n = 1)) / count(*), 1) as j1_pct,
  round(100.0 * count(*) filter (where exists (select 1 from seen s where s.device = f.device and s.n between 7 and 8)) / count(*), 1) as j7_pct,
  round(100.0 * count(*) filter (where exists (select 1 from seen s where s.device = f.device and s.n between 28 and 32)) / count(*), 1) as j30_pct
from first f group by 1 order by 1 desc;

-- ---------- Entonnoir : de l'installation à l'écran Soul Pro ----------
create or replace view public.mesure_entonnoir as
select etape, joueurs from (
  select 1 as o, 'Installation' as etape, count(distinct device) as joueurs from public.events where name = 'install'
  union all select 2, 'Inscription finie', count(distinct device) from public.events where name = 'onboarding_done'
  union all select 3, 'Revenu un autre jour', count(distinct device) from public.events where name = 'day_end'
  union all select 4, 'Niveau 3 atteint', count(distinct device) from public.events where name = 'level' and level >= 3
  union all select 5, 'Jour 7 atteint', count(distinct device) from public.events where day >= 7
  union all select 6, 'Écran Soul Pro vu', count(distinct device) from public.events where name = 'paywall_view'
) t order by o;

-- ---------- Ce qui est utilisé : onglets et outils ouverts sur 30 jours ----------
create or replace view public.mesure_usage as
select name as type, props->>'v' as lieu, count(*) as ouvertures, count(distinct device) as joueurs
from public.events where name in ('tab', 'tool') and at > now() - interval '30 days'
group by 1, 2 order by ouvertures desc;

-- Les tableaux ne sont lisibles que par toi (Table Editor ou SQL Editor), jamais depuis l'appli.
revoke all on public.mesure_retour, public.mesure_entonnoir, public.mesure_usage from anon, authenticated;

-- Durée de conservation annoncée : 13 mois. À relancer de temps en temps (ou avec pg_cron) :
-- delete from public.events where at < now() - interval '13 months';

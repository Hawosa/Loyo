-- 0002 · Le modèle de Loyo
-- Six tables : proprietaires, biens, locataires, baux, echeances, paiements_loyer.
-- Règle d'or : une agence (un compte) ne voit, ne modifie et ne relie jamais
-- rien qui appartient à une autre. Deux barrières :
--   1. la RLS : chaque ligne n'est visible que par son user_id ;
--   2. les clés étrangères composées (x_id, user_id) : la base refuse
--      physiquement qu'un bail vise le bien d'une autre agence.

-- ─────────────────────────────────────────────────────────────
-- Propriétaires : les clients de l'agence, souvent à l'étranger.
-- jeton_rapport : 64 caractères aléatoires pour le lien secret du rapport.
-- ─────────────────────────────────────────────────────────────
create table public.proprietaires (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nom_complet text not null check (char_length(nom_complet) between 2 and 120),
  telephone text check (telephone is null or telephone ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  pays text check (pays is null or char_length(pays) between 2 and 60),
  jeton_rapport text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
    check (char_length(jeton_rapport) >= 32),
  cree_le timestamptz not null default now(),
  unique (id, user_id)
);

-- ─────────────────────────────────────────────────────────────
-- Biens : les logements et locaux gérés.
-- ─────────────────────────────────────────────────────────────
create table public.biens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  proprietaire_id uuid not null,
  nom text not null check (char_length(nom) between 2 and 120),
  adresse text check (adresse is null or char_length(adresse) <= 200),
  quartier text check (quartier is null or char_length(quartier) <= 80),
  ville text not null default 'Abidjan' check (char_length(ville) between 2 and 80),
  type text not null default 'appartement'
    check (type in ('studio', 'appartement', 'villa', 'magasin', 'bureau')),
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  -- Le propriétaire doit appartenir à la même agence.
  foreign key (proprietaire_id, user_id) references public.proprietaires (id, user_id)
);

-- ─────────────────────────────────────────────────────────────
-- Locataires : téléphone au format international (+225...).
-- ─────────────────────────────────────────────────────────────
create table public.locataires (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nom_complet text not null check (char_length(nom_complet) between 2 and 120),
  telephone text not null check (telephone ~ '^\+[1-9][0-9]{7,14}$'),
  cree_le timestamptz not null default now(),
  unique (id, user_id)
);

-- ─────────────────────────────────────────────────────────────
-- Baux : un locataire dans un bien, à un loyer donné.
-- fin vide = bail actif. Un seul bail actif par bien.
-- ─────────────────────────────────────────────────────────────
create table public.baux (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  bien_id uuid not null,
  locataire_id uuid not null,
  loyer_mensuel integer not null check (loyer_mensuel > 0 and loyer_mensuel <= 100000000),
  jour_echeance smallint not null default 5 check (jour_echeance between 1 and 28),
  debut date not null,
  fin date,
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  check (fin is null or fin >= debut),
  -- Supprimer un bien (sans bail actif) efface son historique de baux.
  foreign key (bien_id, user_id) references public.biens (id, user_id) on delete cascade,
  -- Un locataire qui a des baux ne peut pas être supprimé.
  foreign key (locataire_id, user_id) references public.locataires (id, user_id)
);

create unique index baux_un_actif_par_bien on public.baux (bien_id) where fin is null;

-- ─────────────────────────────────────────────────────────────
-- Échéances : ce que le locataire doit pour un mois.
-- mois = premier jour du mois. Une seule échéance par bail et par mois.
-- ─────────────────────────────────────────────────────────────
create table public.echeances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  bail_id uuid not null,
  mois date not null check (extract(day from mois) = 1),
  montant_du integer not null check (montant_du > 0 and montant_du <= 100000000),
  date_limite date not null,
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  unique (bail_id, mois),
  foreign key (bail_id, user_id) references public.baux (id, user_id) on delete cascade
);

-- ─────────────────────────────────────────────────────────────
-- Paiements : un ou plusieurs versements sur une échéance.
-- ─────────────────────────────────────────────────────────────
create table public.paiements_loyer (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  echeance_id uuid not null,
  montant integer not null check (montant > 0 and montant <= 100000000),
  paye_le date not null default current_date,
  moyen text not null default 'especes' check (moyen in ('especes', 'mobile_money', 'virement')),
  note text check (note is null or char_length(note) <= 500),
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  foreign key (echeance_id, user_id) references public.echeances (id, user_id) on delete cascade
);

-- ─────────────────────────────────────────────────────────────
-- Index : user_id et chaque clé étrangère.
-- ─────────────────────────────────────────────────────────────
create index proprietaires_user_id_idx on public.proprietaires (user_id);
create index biens_user_id_idx on public.biens (user_id);
create index biens_proprietaire_idx on public.biens (proprietaire_id, user_id);
create index locataires_user_id_idx on public.locataires (user_id);
create index baux_user_id_idx on public.baux (user_id);
create index baux_bien_idx on public.baux (bien_id, user_id);
create index baux_locataire_idx on public.baux (locataire_id, user_id);
create index echeances_user_id_idx on public.echeances (user_id);
create index echeances_bail_idx on public.echeances (bail_id, user_id);
create index echeances_mois_idx on public.echeances (user_id, mois);
create index paiements_user_id_idx on public.paiements_loyer (user_id);
create index paiements_echeance_idx on public.paiements_loyer (echeance_id, user_id);

-- ─────────────────────────────────────────────────────────────
-- RLS : activée partout, 4 policies par table, réservées aux connectés.
-- ─────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['proprietaires', 'biens', 'locataires', 'baux', 'echeances', 'paiements_loyer']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t || '_delete', t);
    -- Les visiteurs anonymes n'ont aucun droit direct sur les tables.
    execute format('revoke all on public.%I from anon', t);
  end loop;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Vue des échéances : tout ce qu'il faut pour le tableau du mois.
-- security_invoker : la vue applique la RLS de la personne connectée.
-- Le statut est calculé, jamais stocké :
--   payee      si payé >= dû
--   en_retard  si la date limite est passée
--   partielle  si un paiement existe
--   a_venir    sinon
-- ─────────────────────────────────────────────────────────────
create view public.vue_echeances
with (security_invoker = true)
as
select
  e.id,
  e.user_id,
  e.bail_id,
  e.mois,
  e.montant_du,
  e.date_limite,
  b.bien_id,
  bi.nom as bien_nom,
  bi.quartier as bien_quartier,
  b.locataire_id,
  l.nom_complet as locataire_nom,
  l.telephone as locataire_telephone,
  bi.proprietaire_id,
  p.nom_complet as proprietaire_nom,
  coalesce(pa.total, 0)::integer as total_paye,
  greatest(e.montant_du - coalesce(pa.total, 0), 0)::integer as reste_du,
  case
    when coalesce(pa.total, 0) >= e.montant_du then 'payee'
    when e.date_limite < current_date then 'en_retard'
    when coalesce(pa.total, 0) > 0 then 'partielle'
    else 'a_venir'
  end as statut
from public.echeances e
join public.baux b on b.id = e.bail_id and b.user_id = e.user_id
join public.biens bi on bi.id = b.bien_id and bi.user_id = b.user_id
join public.locataires l on l.id = b.locataire_id and l.user_id = b.user_id
join public.proprietaires p on p.id = bi.proprietaire_id and p.user_id = bi.user_id
left join lateral (
  select sum(pl.montant) as total
  from public.paiements_loyer pl
  where pl.echeance_id = e.id and pl.user_id = e.user_id
) pa on true;

revoke all on public.vue_echeances from anon;

-- ─────────────────────────────────────────────────────────────
-- generer_echeances : crée l'échéance du mois pour chaque bail en cours
-- de l'agence connectée. Peut être relancée : jamais de doublon.
-- ─────────────────────────────────────────────────────────────
create or replace function public.generer_echeances(p_mois date)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_mois date := date_trunc('month', p_mois)::date;
  v_fin_mois date := (date_trunc('month', p_mois) + interval '1 month - 1 day')::date;
  v_nombre integer;
begin
  if auth.uid() is null then
    return 0;
  end if;

  insert into public.echeances (user_id, bail_id, mois, montant_du, date_limite)
  select b.user_id, b.id, v_mois, b.loyer_mensuel, v_mois + (b.jour_echeance - 1)
  from public.baux b
  where b.user_id = auth.uid()
    and b.debut <= v_fin_mois
    and (b.fin is null or b.fin >= v_mois)
  on conflict (bail_id, mois) do nothing;

  get diagnostics v_nombre = row_count;
  return v_nombre;
end;
$$;

revoke execute on function public.generer_echeances(date) from public, anon;
grant execute on function public.generer_echeances(date) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- rapport_proprietaire : le rapport public, sans compte.
-- Ne renvoie QUE les biens du propriétaire dont le jeton correspond.
-- Jeton trop court (< 32 caractères) : rien.
-- Si l'échéance du mois n'a pas encore été créée, on la calcule à la volée
-- à partir du bail en cours (sans rien écrire).
-- ─────────────────────────────────────────────────────────────
create or replace function public.rapport_proprietaire(p_jeton text, p_mois date)
returns table (
  proprietaire_nom text,
  agence_nom text,
  bien_nom text,
  quartier text,
  montant_du integer,
  total_paye integer,
  statut text
)
language sql
stable
security definer
set search_path = ''
as $$
  with mois as (
    select date_trunc('month', p_mois)::date as debut,
           (date_trunc('month', p_mois) + interval '1 month - 1 day')::date as fin
  ),
  proprio as (
    select p.id, p.user_id, p.nom_complet
    from public.proprietaires p
    where p_jeton is not null
      and char_length(p_jeton) >= 32
      and p.jeton_rapport = p_jeton
  ),
  lignes as (
    select
      bi.nom as bien_nom,
      bi.quartier,
      coalesce(e.montant_du, ba.loyer_mensuel) as montant_du,
      coalesce(e.date_limite, m.debut + (ba.jour_echeance - 1)) as date_limite,
      coalesce((
        select sum(pl.montant) from public.paiements_loyer pl
        where pl.echeance_id = e.id and pl.user_id = e.user_id
      ), 0)::integer as total_paye,
      (e.id is not null or ba.id is not null) as occupe
    from proprio pr
    cross join mois m
    join public.biens bi on bi.proprietaire_id = pr.id and bi.user_id = pr.user_id
    left join lateral (
      select b.* from public.baux b
      where b.bien_id = bi.id and b.user_id = bi.user_id
        and b.debut <= m.fin and (b.fin is null or b.fin >= m.debut)
      order by b.debut desc
      limit 1
    ) ba on true
    left join public.echeances e
      on e.bail_id = ba.id and e.user_id = ba.user_id and e.mois = m.debut
  )
  select
    pr.nom_complet,
    pf.nom_agence,
    l.bien_nom,
    l.quartier,
    case when l.occupe then l.montant_du end,
    case when l.occupe then l.total_paye end,
    case
      when l.bien_nom is null then null
      when not l.occupe then 'vacant'
      when l.total_paye >= l.montant_du then 'payee'
      when l.date_limite < current_date then 'en_retard'
      when l.total_paye > 0 then 'partielle'
      else 'a_venir'
    end
  from proprio pr
  left join public.profils pf on pf.user_id = pr.user_id
  left join lignes l on true
  order by l.bien_nom nulls first;
$$;

revoke execute on function public.rapport_proprietaire(text, date) from public;
grant execute on function public.rapport_proprietaire(text, date) to anon, authenticated;

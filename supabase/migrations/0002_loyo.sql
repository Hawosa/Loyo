-- =====================================================================
-- 0002 · Le modèle de Loyo
-- 6 tables : proprietaires, biens, locataires, baux, echeances, paiements_loyer.
--
-- Le « videur » : chaque ligne porte user_id (l'agence propriétaire de la ligne).
--  1. La RLS ne laisse chaque agence voir et toucher que ses lignes.
--  2. Les clés étrangères COMPOSÉES (id, user_id) empêchent la base elle-même
--     de relier une ligne à une ligne d'une autre agence.
-- Montants : entiers positifs en FCFA (pas de centimes).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Propriétaires : les clients de l'agence, souvent à l'étranger.
-- ---------------------------------------------------------------------
create table public.proprietaires (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom_complet text not null check (char_length(nom_complet) between 2 and 120),
  -- Téléphone au format international : +225..., sans espaces.
  telephone text check (telephone is null or telephone ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  pays text not null default 'Côte d''Ivoire' check (char_length(pays) between 2 and 60),
  -- Jeton secret du rapport : 64 caractères aléatoires, unique.
  jeton_rapport text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
    check (char_length(jeton_rapport) >= 32),
  cree_le timestamptz not null default now(),
  unique (id, user_id)
);

-- ---------------------------------------------------------------------
-- Biens : les logements et locaux gérés.
-- ---------------------------------------------------------------------
create table public.biens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  proprietaire_id uuid not null,
  nom text not null check (char_length(nom) between 2 and 80),
  adresse text check (adresse is null or char_length(adresse) <= 200),
  quartier text not null check (char_length(quartier) between 2 and 60),
  ville text not null default 'Abidjan' check (char_length(ville) between 2 and 60),
  type text not null check (type in ('studio', 'appartement', 'villa', 'magasin', 'bureau')),
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  -- Un bien ne peut appartenir qu'à un propriétaire de la MÊME agence.
  -- On ne peut pas supprimer un propriétaire qui a encore des biens.
  foreign key (proprietaire_id, user_id) references public.proprietaires (id, user_id)
);

-- ---------------------------------------------------------------------
-- Locataires.
-- ---------------------------------------------------------------------
create table public.locataires (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom_complet text not null check (char_length(nom_complet) between 2 and 120),
  -- Obligatoire : c'est le numéro WhatsApp utilisé pour les relances.
  telephone text not null check (telephone ~ '^\+[1-9][0-9]{7,14}$'),
  cree_le timestamptz not null default now(),
  unique (id, user_id)
);

-- ---------------------------------------------------------------------
-- Baux : un locataire dans un bien, avec un loyer et un jour d'échéance.
-- ---------------------------------------------------------------------
create table public.baux (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bien_id uuid not null,
  locataire_id uuid not null,
  loyer_mensuel integer not null check (loyer_mensuel > 0 and loyer_mensuel <= 100000000),
  -- Entre 1 et 28 pour que chaque mois ait ce jour.
  jour_echeance smallint not null check (jour_echeance between 1 and 28),
  debut date not null,
  fin date,
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  check (fin is null or fin >= debut),
  -- Supprimer un bien supprime l'historique de ses baux (l'application refuse
  -- d'abord la suppression si un bail est encore actif).
  foreign key (bien_id, user_id) references public.biens (id, user_id) on delete cascade,
  -- On ne peut pas supprimer un locataire qui a des baux.
  foreign key (locataire_id, user_id) references public.locataires (id, user_id)
);

-- Un seul bail actif (sans date de fin) par bien.
create unique index baux_un_seul_actif_par_bien on public.baux (bien_id) where fin is null;

-- ---------------------------------------------------------------------
-- Échéances : ce qui est dû pour un bail, un mois donné.
-- ---------------------------------------------------------------------
create table public.echeances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bail_id uuid not null,
  -- Toujours le premier jour du mois.
  mois date not null check (extract(day from mois) = 1),
  montant_du integer not null check (montant_du > 0 and montant_du <= 100000000),
  date_limite date not null,
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  -- Une seule échéance par bail et par mois.
  unique (bail_id, mois),
  foreign key (bail_id, user_id) references public.baux (id, user_id) on delete cascade
);

-- ---------------------------------------------------------------------
-- Paiements : chaque encaissement (un loyer peut être payé en plusieurs fois).
-- ---------------------------------------------------------------------
create table public.paiements_loyer (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  echeance_id uuid not null,
  montant integer not null check (montant > 0 and montant <= 100000000),
  paye_le date not null default current_date,
  moyen text not null check (moyen in ('especes', 'mobile_money', 'virement')),
  note text check (note is null or char_length(note) <= 280),
  cree_le timestamptz not null default now(),
  unique (id, user_id),
  foreign key (echeance_id, user_id) references public.echeances (id, user_id) on delete cascade
);

-- ---------------------------------------------------------------------
-- Index : sur user_id (filtre de la RLS) et sur chaque clé étrangère.
-- ---------------------------------------------------------------------
create index proprietaires_user_id_idx on public.proprietaires (user_id);
create index biens_user_id_idx on public.biens (user_id);
create index biens_proprietaire_idx on public.biens (proprietaire_id, user_id);
create index locataires_user_id_idx on public.locataires (user_id);
create index baux_user_id_idx on public.baux (user_id);
create index baux_bien_idx on public.baux (bien_id, user_id);
create index baux_locataire_idx on public.baux (locataire_id, user_id);
create index echeances_user_id_mois_idx on public.echeances (user_id, mois);
create index echeances_bail_idx on public.echeances (bail_id, user_id);
create index paiements_loyer_user_id_idx on public.paiements_loyer (user_id);
create index paiements_loyer_echeance_idx on public.paiements_loyer (echeance_id, user_id);

-- ---------------------------------------------------------------------
-- RLS : 4 règles par table. Chaque agence ne voit et ne touche que ses lignes.
-- ---------------------------------------------------------------------
alter table public.proprietaires enable row level security;
alter table public.biens enable row level security;
alter table public.locataires enable row level security;
alter table public.baux enable row level security;
alter table public.echeances enable row level security;
alter table public.paiements_loyer enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['proprietaires', 'biens', 'locataires', 'baux', 'echeances', 'paiements_loyer']
  loop
    execute format('create policy "%1$s : lire les siens" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s : créer les siens" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s : modifier les siens" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s : supprimer les siens" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
    -- Les visiteurs non connectés n'ont aucun droit direct sur les tables.
    execute format('revoke all on public.%I from anon', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Vue des échéances : tout ce qu'il faut pour le tableau « Ce mois-ci ».
-- security_invoker : la vue applique la RLS de la personne connectée.
-- Le statut est CALCULÉ, jamais stocké.
-- ---------------------------------------------------------------------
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
  bx.bien_id,
  bi.nom as bien_nom,
  bi.quartier as bien_quartier,
  bx.locataire_id,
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
join public.baux bx on bx.id = e.bail_id and bx.user_id = e.user_id
join public.biens bi on bi.id = bx.bien_id and bi.user_id = bx.user_id
join public.locataires l on l.id = bx.locataire_id and l.user_id = bx.user_id
join public.proprietaires p on p.id = bi.proprietaire_id and p.user_id = bi.user_id
left join lateral (
  select sum(pl.montant) as total
  from public.paiements_loyer pl
  where pl.echeance_id = e.id and pl.user_id = e.user_id
) pa on true;

revoke all on public.vue_echeances from anon;

-- ---------------------------------------------------------------------
-- generer_echeances : crée l'échéance du mois pour chaque bail actif
-- de l'agence connectée. Peut être relancée sans créer de doublon.
-- ---------------------------------------------------------------------
create function public.generer_echeances(p_mois date)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_mois date := date_trunc('month', p_mois)::date;
  v_fin_mois date := (date_trunc('month', p_mois) + interval '1 month' - interval '1 day')::date;
  v_crees integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Connexion requise';
  end if;

  insert into public.echeances (user_id, bail_id, mois, montant_du, date_limite)
  select b.user_id, b.id, v_mois, b.loyer_mensuel, v_mois + (b.jour_echeance - 1)
  from public.baux b
  where b.user_id = (select auth.uid())
    -- Le bail a commencé avant la fin du mois et n'était pas terminé avant son début.
    and b.debut <= v_fin_mois
    and (b.fin is null or b.fin >= v_mois)
  on conflict (bail_id, mois) do nothing;

  get diagnostics v_crees = row_count;
  return v_crees;
end;
$$;

revoke execute on function public.generer_echeances(date) from public, anon;
grant execute on function public.generer_echeances(date) to authenticated;

-- ---------------------------------------------------------------------
-- rapport_proprietaire : la page publique du propriétaire, sans compte.
-- SECURITY DEFINER pour lire sans connexion, mais ne renvoie QUE les biens
-- du propriétaire dont le jeton correspond exactement. Jeton trop court : rien.
-- Si le propriétaire n'a encore aucun bien, une seule ligne avec bien_nom vide.
-- ---------------------------------------------------------------------
create function public.rapport_proprietaire(p_jeton text, p_mois date)
returns table (
  proprietaire_nom text,
  agence_nom text,
  bien_nom text,
  bien_quartier text,
  montant_du integer,
  total_paye integer,
  statut text
)
language sql
stable
security definer
set search_path = ''
as $$
  with params as (
    select
      date_trunc('month', coalesce(p_mois, current_date))::date as mois,
      (date_trunc('month', coalesce(p_mois, current_date)) + interval '1 month' - interval '1 day')::date as fin_mois
  ),
  proprio as (
    select p.id, p.user_id, p.nom_complet
    from public.proprietaires p
    where char_length(coalesce(p_jeton, '')) >= 32
      and p.jeton_rapport = p_jeton
  )
  select
    pr.nom_complet,
    a.nom,
    bi.nom,
    bi.quartier,
    coalesce(e.montant_du, bx.loyer_mensuel),
    coalesce(pa.total, 0)::integer,
    case
      when bi.id is null then null
      when bx.id is null then 'vacant'
      when coalesce(pa.total, 0) >= coalesce(e.montant_du, bx.loyer_mensuel) then 'payee'
      when coalesce(e.date_limite, prm.mois + (bx.jour_echeance - 1)) < current_date then 'en_retard'
      when coalesce(pa.total, 0) > 0 then 'partielle'
      else 'a_venir'
    end
  from proprio pr
  cross join params prm
  left join public.agences a on a.user_id = pr.user_id
  left join public.biens bi on bi.proprietaire_id = pr.id and bi.user_id = pr.user_id
  -- Le bail en cours ce mois-là (le plus récent s'il y en a eu deux).
  left join lateral (
    select b.id, b.loyer_mensuel, b.jour_echeance
    from public.baux b
    where b.bien_id = bi.id and b.user_id = pr.user_id
      and b.debut <= prm.fin_mois
      and (b.fin is null or b.fin >= prm.mois)
    order by b.debut desc
    limit 1
  ) bx on true
  left join public.echeances e
    on e.bail_id = bx.id and e.user_id = pr.user_id and e.mois = prm.mois
  left join lateral (
    select sum(pl.montant) as total
    from public.paiements_loyer pl
    where pl.echeance_id = e.id and pl.user_id = pr.user_id
  ) pa on true
  order by bi.nom nulls first;
$$;

revoke execute on function public.rapport_proprietaire(text, date) from public;
grant execute on function public.rapport_proprietaire(text, date) to anon, authenticated;

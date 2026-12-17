-- 0005 · L'espace admin du propriétaire du logiciel (/admin)
--
-- Ce que crée cette migration :
--   1. plans                 : les formules (Découverte, Agence, Développement). Même définition
--                              que celle prévue par la refonte multi-agences (0006+).
--   2. admins                : qui est admin. Personne ne peut s'y ajouter depuis le site.
--   3. est_admin()           : vrai si l'utilisateur connecté est admin.
--   4. journal_admin         : chaque action de l'admin. Lecture admin, écriture par les fonctions.
--   5. abonnements           : l'abonnement de chaque compte (essai de 7 jours à l'inscription).
--   6. paiements_abonnement  : les paiements d'abonnement notés par l'admin. Jamais supprimés.
--   7. profils.derniere_activite + marquer_activite() : au plus une écriture toutes les 5 minutes.
--   8. Les fonctions admin_* : lectures « toutes les lignes » et actions, chacune vérifie
--      est_admin() avant tout. L'application n'utilise donc aucune clé secrète.
--
-- Exception assumée à la règle « 4 policies par table » : ces tables n'ont qu'une policy
-- de lecture ; aucune écriture n'est possible directement, seulement via les fonctions.

-- ─────────────────────────────────────────────────────────────
-- 1. Plans
-- ─────────────────────────────────────────────────────────────
create table public.plans (
  id text primary key check (id ~ '^[a-z_]{2,30}$'),
  nom text not null check (char_length(nom) between 2 and 60),
  prix_mensuel integer check (prix_mensuel is null or prix_mensuel >= 0), -- FCFA, null = sur devis
  limite_biens integer check (limite_biens is null or limite_biens > 0), -- null = illimité
  limite_utilisateurs integer check (limite_utilisateurs is null or limite_utilisateurs > 0),
  actif boolean not null default true
);

insert into public.plans (id, nom, prix_mensuel, limite_biens, limite_utilisateurs) values
  ('decouverte', 'Découverte', 0, 5, 1),
  ('agence', 'Agence', 15000, 40, 5),
  ('developpement', 'Développement', null, null, null);

alter table public.plans enable row level security;
create policy plans_lecture on public.plans for select to authenticated using (true);
revoke all on public.plans from anon;
revoke insert, update, delete on public.plans from authenticated;

-- ─────────────────────────────────────────────────────────────
-- 2. Admins : RLS activée, AUCUNE policy, aucun droit pour anon/authenticated.
-- ─────────────────────────────────────────────────────────────
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- 3. est_admin()
-- ─────────────────────────────────────────────────────────────
create function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

revoke execute on function public.est_admin() from public, anon;
grant execute on function public.est_admin() to authenticated;

-- Garde commune : lève une erreur « accès refusé » si l'appelant n'est pas admin.
create function public.exiger_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.est_admin() then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;
  return (select auth.uid());
end;
$$;

revoke execute on function public.exiger_admin() from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- 4. Journal admin
-- ─────────────────────────────────────────────────────────────
create table public.journal_admin (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users on delete set null,
  action text not null check (action in ('activer', 'prolonger', 'changer_plan', 'suspendre')),
  cible uuid, -- le compte client concerné (pas de clé étrangère : le journal survit au compte)
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index journal_admin_created_at_idx on public.journal_admin (created_at desc);
create index journal_admin_cible_idx on public.journal_admin (cible);
create index journal_admin_admin_idx on public.journal_admin (admin_id);

alter table public.journal_admin enable row level security;
create policy journal_admin_lecture on public.journal_admin for select to authenticated
  using ((select public.est_admin()));
revoke all on public.journal_admin from anon, authenticated;
grant select on public.journal_admin to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 5. Abonnements : un par compte.
-- statut enregistré : essai, actif ou suspendu. L'état affiché (Essai, Actif,
-- Expire bientôt, Expiré, Inactif) est CALCULÉ avec la date de fin.
-- ─────────────────────────────────────────────────────────────
create table public.abonnements (
  user_id uuid primary key references auth.users on delete cascade,
  plan_id text not null default 'agence' references public.plans,
  statut text not null default 'essai' check (statut in ('essai', 'actif', 'suspendu')),
  debut timestamptz not null default now(),
  fin timestamptz not null default now() + interval '7 days',
  modifie_le timestamptz not null default now(),
  check (fin >= debut)
);

create index abonnements_plan_idx on public.abonnements (plan_id);

alter table public.abonnements enable row level security;
create policy abonnements_lecture on public.abonnements for select to authenticated
  using ((select auth.uid()) = user_id or (select public.est_admin()));
revoke all on public.abonnements from anon, authenticated;
grant select on public.abonnements to authenticated;

-- Essai de 7 jours du plan Agence à chaque inscription.
create function public.creer_abonnement_essai()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.abonnements (user_id, plan_id, statut, debut, fin)
  values (new.id, 'agence', 'essai', now(), now() + interval '7 days')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.creer_abonnement_essai() from public, anon, authenticated;

create trigger abonnement_a_l_inscription
  after insert on auth.users
  for each row execute function public.creer_abonnement_essai();

-- Comptes déjà inscrits : leur essai de 7 jours compte depuis leur inscription.
insert into public.abonnements (user_id, plan_id, statut, debut, fin)
select u.id, 'agence', 'essai', u.created_at, u.created_at + interval '7 days'
from auth.users u
on conflict (user_id) do nothing;

-- ─────────────────────────────────────────────────────────────
-- 6. Paiements d'abonnement : jamais supprimés (pas de cascade).
-- ─────────────────────────────────────────────────────────────
create table public.paiements_abonnement (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete restrict,
  plan_id text not null references public.plans,
  montant integer not null check (montant >= 0 and montant <= 100000000),
  devise text not null default 'XOF' check (devise = 'XOF'),
  fournisseur text not null default 'manuel' check (fournisseur in ('manuel', 'wave', 'orange_money')),
  reference text not null check (char_length(reference) between 2 and 80),
  statut text not null default 'valide' check (statut in ('a_verifier', 'valide', 'annule')),
  periode_debut timestamptz not null,
  periode_fin timestamptz not null,
  enregistre_par uuid references auth.users on delete set null,
  cree_le timestamptz not null default now(),
  check (periode_fin > periode_debut),
  -- Une même référence ne peut pas être saisie deux fois (double clic, erreur de copie).
  unique (fournisseur, reference)
);

create index paiements_abonnement_user_idx on public.paiements_abonnement (user_id);
create index paiements_abonnement_cree_le_idx on public.paiements_abonnement (cree_le desc);
create index paiements_abonnement_plan_idx on public.paiements_abonnement (plan_id);
create index paiements_abonnement_enregistre_par_idx on public.paiements_abonnement (enregistre_par);

alter table public.paiements_abonnement enable row level security;
create policy paiements_abonnement_lecture on public.paiements_abonnement for select to authenticated
  using ((select auth.uid()) = user_id or (select public.est_admin()));
revoke all on public.paiements_abonnement from anon, authenticated;
grant select on public.paiements_abonnement to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 7. Dernière activité (au plus une écriture toutes les 5 minutes)
-- La colonne n'est pas modifiable directement : seulement via marquer_activite().
-- ─────────────────────────────────────────────────────────────
alter table public.profils add column derniere_activite timestamptz;

create function public.marquer_activite()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profils
  set derniere_activite = now()
  where user_id = (select auth.uid())
    and (derniere_activite is null or derniere_activite < now() - interval '5 minutes');
$$;

revoke execute on function public.marquer_activite() from public, anon;
grant execute on function public.marquer_activite() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 8. Fonctions admin : lectures
-- ─────────────────────────────────────────────────────────────

-- Tous les comptes, avec leur abonnement et leurs chiffres d'usage.
create function public.admin_utilisateurs()
returns table (
  user_id uuid,
  email text,
  telephone text,
  nom_agence text,
  inscrit_le timestamptz,
  derniere_connexion timestamptz,
  derniere_activite timestamptz,
  plan_id text,
  plan_nom text,
  prix_mensuel integer,
  statut text,
  debut timestamptz,
  fin timestamptz,
  nb_biens bigint,
  nb_locataires bigint,
  nb_baux_actifs bigint,
  est_admin boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_admin();
  return query
  select
    u.id,
    u.email::text,
    coalesce(pf.whatsapp_agence, nullif(u.phone, '')::text),
    pf.nom_agence,
    u.created_at,
    u.last_sign_in_at,
    pf.derniere_activite,
    ab.plan_id,
    pl.nom,
    pl.prix_mensuel,
    ab.statut,
    ab.debut,
    ab.fin,
    (select count(*) from public.biens b where b.user_id = u.id),
    (select count(*) from public.locataires l where l.user_id = u.id),
    (select count(*) from public.baux x where x.user_id = u.id and (x.fin is null or x.fin >= current_date)),
    exists (select 1 from public.admins a where a.user_id = u.id)
  from auth.users u
  left join public.profils pf on pf.user_id = u.id
  left join public.abonnements ab on ab.user_id = u.id
  left join public.plans pl on pl.id = ab.plan_id
  order by u.created_at desc;
end;
$$;

-- Tous les paiements d'abonnement, avec le nom et l'e-mail du client.
create function public.admin_paiements()
returns table (
  id uuid,
  user_id uuid,
  email text,
  nom_agence text,
  plan_id text,
  montant integer,
  devise text,
  fournisseur text,
  reference text,
  statut text,
  periode_debut timestamptz,
  periode_fin timestamptz,
  cree_le timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_admin();
  return query
  select p.id, p.user_id, u.email::text, pf.nom_agence, p.plan_id, p.montant, p.devise,
         p.fournisseur, p.reference, p.statut, p.periode_debut, p.periode_fin, p.cree_le
  from public.paiements_abonnement p
  left join auth.users u on u.id = p.user_id
  left join public.profils pf on pf.user_id = p.user_id
  order by p.cree_le desc;
end;
$$;

-- Le journal, avec l'e-mail de l'admin et celui du client visé.
create function public.admin_journal()
returns table (
  id uuid,
  admin_id uuid,
  admin_email text,
  action text,
  cible uuid,
  cible_email text,
  cible_nom text,
  details jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_admin();
  return query
  select j.id, j.admin_id, ua.email::text, j.action, j.cible, uc.email::text, pf.nom_agence,
         j.details, j.created_at
  from public.journal_admin j
  left join auth.users ua on ua.id = j.admin_id
  left join auth.users uc on uc.id = j.cible
  left join public.profils pf on pf.user_id = j.cible
  order by j.created_at desc;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 9. Fonctions admin : actions. Chacune vérifie est_admin(), agit, puis écrit
-- dans journal_admin, dans la même transaction (tout ou rien).
-- ─────────────────────────────────────────────────────────────

-- Activer 30 jours après un paiement reçu (référence obligatoire).
create function public.admin_activer(p_user_id uuid, p_reference text, p_plan_id text default 'agence')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public.exiger_admin();
  v_ref text := trim(coalesce(p_reference, ''));
  v_prix integer;
  v_debut timestamptz := now();
  v_fin timestamptz := now() + interval '30 days';
begin
  if char_length(v_ref) < 2 or char_length(v_ref) > 80 then
    raise exception 'La référence du paiement est obligatoire (2 à 80 caractères).' using errcode = '22023';
  end if;
  select prix_mensuel into v_prix from public.plans where id = p_plan_id and actif;
  if v_prix is null then
    raise exception 'Plan inconnu ou sans prix fixe.' using errcode = '22023';
  end if;
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'Compte introuvable.' using errcode = '22023';
  end if;

  insert into public.paiements_abonnement
    (user_id, plan_id, montant, fournisseur, reference, statut, periode_debut, periode_fin, enregistre_par)
  values (p_user_id, p_plan_id, v_prix, 'manuel', v_ref, 'valide', v_debut, v_fin, v_admin);

  insert into public.abonnements (user_id, plan_id, statut, debut, fin, modifie_le)
  values (p_user_id, p_plan_id, 'actif', v_debut, v_fin, now())
  on conflict (user_id) do update
    set plan_id = excluded.plan_id, statut = 'actif', debut = excluded.debut,
        fin = excluded.fin, modifie_le = now();

  insert into public.journal_admin (admin_id, action, cible, details)
  values (v_admin, 'activer', p_user_id,
          jsonb_build_object('reference', v_ref, 'plan', p_plan_id, 'montant', v_prix, 'fin', v_fin));
end;
$$;

-- Prolonger de 30 jours à partir de la fin actuelle (ou d'aujourd'hui si elle est passée).
create function public.admin_prolonger(p_user_id uuid, p_motif text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public.exiger_admin();
  v_ancienne timestamptz;
  v_fin timestamptz;
begin
  select fin into v_ancienne from public.abonnements where user_id = p_user_id for update;
  if not found then
    raise exception 'Ce compte n''a pas d''abonnement.' using errcode = '22023';
  end if;
  v_fin := greatest(v_ancienne, now()) + interval '30 days';

  update public.abonnements
  set fin = v_fin, statut = case when statut = 'suspendu' then 'actif' else statut end, modifie_le = now()
  where user_id = p_user_id;

  insert into public.journal_admin (admin_id, action, cible, details)
  values (v_admin, 'prolonger', p_user_id,
          jsonb_build_object('ancienne_fin', v_ancienne, 'fin', v_fin,
                             'motif', left(nullif(trim(coalesce(p_motif, '')), ''), 200)));
end;
$$;

-- Changer de plan (sans changer la date de fin).
create function public.admin_changer_plan(p_user_id uuid, p_plan_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public.exiger_admin();
  v_ancien text;
begin
  if not exists (select 1 from public.plans where id = p_plan_id and actif) then
    raise exception 'Plan inconnu.' using errcode = '22023';
  end if;
  select plan_id into v_ancien from public.abonnements where user_id = p_user_id for update;
  if not found then
    raise exception 'Ce compte n''a pas d''abonnement.' using errcode = '22023';
  end if;

  update public.abonnements set plan_id = p_plan_id, modifie_le = now() where user_id = p_user_id;

  insert into public.journal_admin (admin_id, action, cible, details)
  values (v_admin, 'changer_plan', p_user_id, jsonb_build_object('ancien_plan', v_ancien, 'plan', p_plan_id));
end;
$$;

-- Suspendre (l'abonnement passe Inactif ; « Activer » ou « Prolonger » le rétablit).
create function public.admin_suspendre(p_user_id uuid, p_motif text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := public.exiger_admin();
  v_ancien text;
begin
  select statut into v_ancien from public.abonnements where user_id = p_user_id for update;
  if not found then
    raise exception 'Ce compte n''a pas d''abonnement.' using errcode = '22023';
  end if;

  update public.abonnements set statut = 'suspendu', modifie_le = now() where user_id = p_user_id;

  insert into public.journal_admin (admin_id, action, cible, details)
  values (v_admin, 'suspendre', p_user_id,
          jsonb_build_object('ancien_statut', v_ancien,
                             'motif', left(nullif(trim(coalesce(p_motif, '')), ''), 200)));
end;
$$;

-- Droits : seuls les connectés peuvent appeler ; chaque fonction refuse les non-admins.
revoke execute on function public.admin_utilisateurs() from public, anon;
revoke execute on function public.admin_paiements() from public, anon;
revoke execute on function public.admin_journal() from public, anon;
revoke execute on function public.admin_activer(uuid, text, text) from public, anon;
revoke execute on function public.admin_prolonger(uuid, text) from public, anon;
revoke execute on function public.admin_changer_plan(uuid, text) from public, anon;
revoke execute on function public.admin_suspendre(uuid, text) from public, anon;
grant execute on function public.admin_utilisateurs() to authenticated;
grant execute on function public.admin_paiements() to authenticated;
grant execute on function public.admin_journal() to authenticated;
grant execute on function public.admin_activer(uuid, text, text) to authenticated;
grant execute on function public.admin_prolonger(uuid, text) to authenticated;
grant execute on function public.admin_changer_plan(uuid, text) to authenticated;
grant execute on function public.admin_suspendre(uuid, text) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 10. Premier admin : le compte du propriétaire du logiciel, retrouvé par son e-mail.
-- ─────────────────────────────────────────────────────────────
-- L'e-mail n'est pas écrit ici (dépôt public). La ligne a été ajoutée à part, une seule fois :
--   insert into public.admins (user_id)
--   select id from auth.users where lower(email) = lower('<e-mail du propriétaire>')
--   on conflict (user_id) do nothing;

-- 0005 · Agences, membres, invitations et permissions
--
-- Jusqu'ici : un compte = une agence (profils.nom_agence).
-- Désormais : une agence est un espace de travail à part entière, avec plusieurs
-- membres, chacun avec un rôle. Une personne peut être membre de plusieurs agences.
--
-- Cette migration AJOUTE des tables et des fonctions ; elle ne touche pas encore
-- aux tables métier (voir 0006). Le numéro WhatsApp de l'agence (0004) est
-- recopié dans agences.telephone. Chaque compte existant reçoit sa propre agence,
-- dont il devient propriétaire (OWNER).
--
-- Rôles : owner (propriétaire de l'agence), admin, manager (gestionnaire),
--         accountant (comptable), viewer (lecteur).
-- La matrice des permissions est décrite dans docs/matrice-permissions.md et
-- codée UNE seule fois ici, dans public.roles_autorises().

-- ─────────────────────────────────────────────────────────────
-- Plans (formules d'abonnement). Table de référence : lecture seule.
-- Les prix restent des hypothèses (docs/cahier-des-charges-sall-immobilier.md).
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
-- Agences : l'espace de travail.
-- Le plan n'est modifiable par aucun membre (droits par colonne plus bas).
-- ─────────────────────────────────────────────────────────────
create table public.agences (
  id uuid primary key default gen_random_uuid(),
  nom_commercial text not null check (char_length(nom_commercial) between 2 and 120),
  telephone text check (telephone is null or telephone ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  adresse text check (adresse is null or char_length(adresse) <= 200),
  ville text not null default 'Dakar' check (char_length(ville) between 2 and 80),
  logo_chemin text check (logo_chemin is null or char_length(logo_chemin) <= 300),
  plan_id text not null default 'decouverte' references public.plans,
  preferences jsonb not null default '{}'::jsonb,
  cree_le timestamptz not null default now(),
  cree_par uuid references auth.users on delete set null,
  archive_le timestamptz
);

-- ─────────────────────────────────────────────────────────────
-- Membres : qui travaille dans quelle agence, avec quel rôle.
-- actif = false : l'accès est coupé immédiatement (la RLS le vérifie à chaque requête).
-- ─────────────────────────────────────────────────────────────
create table public.membres_agence (
  id uuid primary key default gen_random_uuid(),
  agence_id uuid not null references public.agences on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('owner', 'admin', 'manager', 'accountant', 'viewer')),
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  invite_par uuid references auth.users on delete set null,
  desactive_le timestamptz,
  desactive_par uuid references auth.users on delete set null,
  unique (agence_id, user_id),
  check (actif or desactive_le is not null)
);

create index membres_user_idx on public.membres_agence (user_id) where actif;
create index membres_agence_idx on public.membres_agence (agence_id);

-- ─────────────────────────────────────────────────────────────
-- Invitations : le jeton n'est JAMAIS stocké en clair (SHA-256 seulement).
-- On ne peut pas inviter directement un OWNER (voir transferer_propriete).
-- ─────────────────────────────────────────────────────────────
create table public.invitations_agence (
  id uuid primary key default gen_random_uuid(),
  agence_id uuid not null references public.agences on delete cascade,
  email text not null check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text not null check (role in ('admin', 'manager', 'accountant', 'viewer')),
  jeton_hache text not null unique check (char_length(jeton_hache) = 64),
  expire_le timestamptz not null default now() + interval '7 days',
  invitee_par uuid references auth.users on delete set null,
  cree_le timestamptz not null default now(),
  acceptee_le timestamptz,
  acceptee_par uuid references auth.users on delete set null,
  revoquee_le timestamptz
);

-- Une seule invitation ouverte par adresse et par agence.
create unique index invitations_une_ouverte
  on public.invitations_agence (agence_id, email)
  where acceptee_le is null and revoquee_le is null;

-- ─────────────────────────────────────────────────────────────
-- Historique des rôles : chaque changement (avant, après, auteur).
-- Écrit uniquement par les fonctions ci-dessous ; jamais modifié ni supprimé.
-- ─────────────────────────────────────────────────────────────
create table public.historique_roles (
  id uuid primary key default gen_random_uuid(),
  agence_id uuid not null references public.agences on delete cascade,
  membre_user_id uuid references auth.users on delete set null,
  action text not null check (action in ('ajout', 'role', 'desactivation', 'reactivation', 'transfert')),
  role_avant text,
  role_apres text,
  actif_apres boolean,
  auteur_id uuid references auth.users on delete set null,
  cree_le timestamptz not null default now()
);

create index historique_roles_agence_idx on public.historique_roles (agence_id, cree_le desc);

-- ─────────────────────────────────────────────────────────────
-- Profil : devient le profil de la PERSONNE (plus de l'agence).
-- nom_agence est conservé (historique) mais n'est plus utilisé.
-- ─────────────────────────────────────────────────────────────
alter table public.profils
  add column nom_complet text check (nom_complet is null or char_length(nom_complet) between 2 and 120),
  add column telephone text check (telephone is null or telephone ~ '^\+[1-9][0-9]{7,14}$'),
  add column agence_active_id uuid references public.agences on delete set null;

grant update (nom_complet, telephone, agence_active_id) on public.profils to authenticated;

-- ─────────────────────────────────────────────────────────────
-- La matrice des permissions (source unique).
-- ─────────────────────────────────────────────────────────────
create or replace function public.roles_autorises(p_permission text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_permission
    -- Lecture : tous les membres actifs.
    when 'agence.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'biens.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'proprietaires.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'locataires.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'baux.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'echeances.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'paiements.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'rapports.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    when 'equipe.voir' then array['owner', 'admin', 'manager', 'accountant', 'viewer']
    -- Gestion du patrimoine.
    when 'biens.creer' then array['owner', 'admin', 'manager']
    when 'biens.modifier' then array['owner', 'admin', 'manager']
    when 'biens.archiver' then array['owner', 'admin']
    when 'proprietaires.creer' then array['owner', 'admin', 'manager']
    when 'proprietaires.modifier' then array['owner', 'admin', 'manager']
    when 'proprietaires.archiver' then array['owner', 'admin']
    when 'locataires.creer' then array['owner', 'admin', 'manager']
    when 'locataires.modifier' then array['owner', 'admin', 'manager']
    when 'locataires.archiver' then array['owner', 'admin']
    when 'baux.creer' then array['owner', 'admin', 'manager']
    when 'baux.terminer' then array['owner', 'admin', 'manager']
    -- Argent.
    when 'paiements.creer' then array['owner', 'admin', 'manager', 'accountant']
    when 'paiements.annuler' then array['owner', 'admin', 'accountant']
    when 'relances.envoyer' then array['owner', 'admin', 'manager', 'accountant']
    when 'rapports.partager' then array['owner', 'admin', 'manager', 'accountant']
    when 'journal.voir' then array['owner', 'admin', 'accountant']
    -- Équipe et paramètres.
    when 'equipe.inviter' then array['owner', 'admin']
    when 'equipe.gerer' then array['owner', 'admin']
    when 'equipe.historique' then array['owner', 'admin']
    when 'agence.modifier' then array['owner', 'admin']
    when 'abonnement.gerer' then array['owner']
    else array[]::text[] -- permission inconnue : refus
  end
$$;

-- Vrai si la personne connectée est membre ACTIF de l'agence avec un rôle autorisé.
-- SECURITY DEFINER : lit membres_agence sans passer par sa RLS (évite une boucle),
-- mais ne renvoie qu'un booléen sur l'utilisateur courant.
create or replace function public.a_la_permission(p_agence uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_agence is not null and exists (
    select 1
    from public.membres_agence m
    join public.agences a on a.id = m.agence_id
    where m.agence_id = p_agence
      and m.user_id = (select auth.uid())
      and m.actif
      and a.archive_le is null
      and m.role = any (public.roles_autorises(p_permission))
  )
$$;

-- Rôle de la personne connectée dans une agence (null si non membre actif).
create or replace function public.mon_role(p_agence uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role from public.membres_agence m
  where m.agence_id = p_agence and m.user_id = (select auth.uid()) and m.actif
$$;

-- Agence utilisée par défaut quand une ligne est créée sans agence_id :
-- l'agence active du profil si la personne y est membre actif, sinon sa seule agence.
-- (Permet à l'application actuelle de continuer à fonctionner pendant la transition.)
create or replace function public.agence_par_defaut()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.agence_active_id from public.profils p
       join public.membres_agence m on m.agence_id = p.agence_active_id and m.user_id = p.user_id and m.actif
      where p.user_id = (select auth.uid())),
    (select min(m.agence_id::text)::uuid from public.membres_agence m
      where m.user_id = (select auth.uid()) and m.actif
     having count(*) = 1)
  )
$$;

revoke execute on function public.roles_autorises(text) from public;
revoke execute on function public.a_la_permission(uuid, text) from public, anon;
revoke execute on function public.mon_role(uuid) from public, anon;
revoke execute on function public.agence_par_defaut() from public, anon;
grant execute on function public.roles_autorises(text) to authenticated;
grant execute on function public.a_la_permission(uuid, text) to authenticated;
grant execute on function public.mon_role(uuid) to authenticated;
grant execute on function public.agence_par_defaut() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- RLS des nouvelles tables.
-- Aucune écriture directe sur membres, invitations, historique : uniquement
-- via les fonctions contrôlées ci-dessous.
-- ─────────────────────────────────────────────────────────────
alter table public.agences enable row level security;
alter table public.membres_agence enable row level security;
alter table public.invitations_agence enable row level security;
alter table public.historique_roles enable row level security;

create policy agences_lecture on public.agences for select to authenticated
  using ((select public.a_la_permission(id, 'agence.voir')));
create policy agences_modification on public.agences for update to authenticated
  using ((select public.a_la_permission(id, 'agence.modifier')))
  with check ((select public.a_la_permission(id, 'agence.modifier')));

create policy membres_lecture on public.membres_agence for select to authenticated
  using (user_id = (select auth.uid()) or (select public.a_la_permission(agence_id, 'equipe.voir')));

create policy invitations_lecture on public.invitations_agence for select to authenticated
  using ((select public.a_la_permission(agence_id, 'equipe.inviter')));

create policy historique_roles_lecture on public.historique_roles for select to authenticated
  using ((select public.a_la_permission(agence_id, 'equipe.historique')));

revoke all on public.agences, public.membres_agence, public.invitations_agence, public.historique_roles from anon;
revoke insert, update, delete on public.agences, public.membres_agence, public.invitations_agence, public.historique_roles from authenticated;
-- L'agence peut modifier ses informations, jamais son plan ni ses dates.
grant update (nom_commercial, telephone, email, adresse, ville, logo_chemin, preferences) on public.agences to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Création d'agence : la personne connectée en devient OWNER.
-- ─────────────────────────────────────────────────────────────
create or replace function public.creer_agence(p_nom text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_nom text := left(trim(coalesce(p_nom, '')), 120);
  v_agence uuid;
begin
  if v_user is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if char_length(v_nom) < 2 then
    raise exception 'Nom d''agence trop court.' using errcode = '23514';
  end if;
  -- Garde-fou contre la création massive d'agences par un même compte.
  if (select count(*) from public.agences where cree_par = v_user and cree_le > now() - interval '1 day') >= 5 then
    raise exception 'Trop d''agences créées aujourd''hui.' using errcode = '54000';
  end if;

  insert into public.agences (nom_commercial, cree_par) values (v_nom, v_user) returning id into v_agence;
  insert into public.membres_agence (agence_id, user_id, role) values (v_agence, v_user, 'owner');
  insert into public.historique_roles (agence_id, membre_user_id, action, role_apres, actif_apres, auteur_id)
    values (v_agence, v_user, 'ajout', 'owner', true, v_user);
  update public.profils set agence_active_id = v_agence where user_id = v_user;
  return v_agence;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Invitations.
-- inviter_membre renvoie le jeton EN CLAIR une seule fois (pour le lien envoyé par e-mail).
-- ─────────────────────────────────────────────────────────────
create or replace function public.inviter_membre(p_agence uuid, p_email text, p_role text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_mon_role text := public.mon_role(p_agence);
  v_email text := lower(trim(coalesce(p_email, '')));
  v_jeton text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if v_user is null or not public.a_la_permission(p_agence, 'equipe.inviter') then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'manager', 'accountant', 'viewer') then
    raise exception 'Rôle invalide.' using errcode = '23514';
  end if;
  -- Un ADMIN ne peut inviter que des rôles inférieurs au sien.
  if v_mon_role = 'admin' and p_role = 'admin' then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.membres_agence m join auth.users u on u.id = m.user_id
    where m.agence_id = p_agence and lower(u.email) = v_email
  ) then
    raise exception 'Cette personne est déjà membre de l''agence.' using errcode = '23505';
  end if;

  insert into public.invitations_agence (agence_id, email, role, jeton_hache, invitee_par)
  values (p_agence, v_email, p_role, encode(extensions.digest(v_jeton, 'sha256'), 'hex'), v_user);
  return v_jeton;
end;
$$;

create or replace function public.revoquer_invitation(p_invitation uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agence uuid;
begin
  select agence_id into v_agence from public.invitations_agence
  where id = p_invitation and acceptee_le is null and revoquee_le is null;
  if v_agence is null or not public.a_la_permission(v_agence, 'equipe.inviter') then
    raise exception 'Invitation introuvable.' using errcode = '42501';
  end if;
  update public.invitations_agence set revoquee_le = now() where id = p_invitation;
end;
$$;

-- Accepter : la personne connectée doit avoir la même adresse e-mail que l'invitation.
-- Toute erreur donne le même message (aucune information sur l'invitation).
create or replace function public.accepter_invitation(p_jeton text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_inv public.invitations_agence%rowtype;
begin
  if v_user is null or p_jeton is null or p_jeton !~ '^[0-9a-f]{64}$' then
    raise exception 'Invitation invalide ou expirée.' using errcode = '42501';
  end if;
  select lower(email) into v_email from auth.users where id = v_user;

  select * into v_inv from public.invitations_agence
  where jeton_hache = encode(extensions.digest(p_jeton, 'sha256'), 'hex')
  for update;

  if v_inv.id is null or v_inv.acceptee_le is not null or v_inv.revoquee_le is not null
     or v_inv.expire_le < now() or v_inv.email <> v_email then
    raise exception 'Invitation invalide ou expirée.' using errcode = '42501';
  end if;

  insert into public.membres_agence (agence_id, user_id, role, invite_par)
  values (v_inv.agence_id, v_user, v_inv.role, v_inv.invitee_par)
  on conflict (agence_id, user_id) do nothing;
  if not found then
    raise exception 'Invitation invalide ou expirée.' using errcode = '42501';
  end if;

  update public.invitations_agence set acceptee_le = now(), acceptee_par = v_user where id = v_inv.id;
  insert into public.historique_roles (agence_id, membre_user_id, action, role_apres, actif_apres, auteur_id)
    values (v_inv.agence_id, v_user, 'ajout', v_inv.role, true, v_inv.invitee_par);
  update public.profils set agence_active_id = coalesce(agence_active_id, v_inv.agence_id) where user_id = v_user;
  return v_inv.agence_id;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- Gestion des membres.
-- Règles : personne ne modifie son propre accès ; un ADMIN n'agit que sur
-- manager, accountant, viewer ; le rôle owner ne se donne que par transfert.
-- ─────────────────────────────────────────────────────────────
create or replace function public.peut_gerer(p_cible public.membres_agence)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_cible.user_id <> (select auth.uid())
     and public.a_la_permission(p_cible.agence_id, 'equipe.gerer')
     and (public.mon_role(p_cible.agence_id) = 'owner'
          or p_cible.role in ('manager', 'accountant', 'viewer'))
$$;

create or replace function public.changer_role(p_membre uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cible public.membres_agence%rowtype;
begin
  select * into v_cible from public.membres_agence where id = p_membre for update;
  if v_cible.id is null or not public.peut_gerer(v_cible) then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'manager', 'accountant', 'viewer') then
    raise exception 'Rôle invalide.' using errcode = '23514';
  end if;
  if public.mon_role(v_cible.agence_id) = 'admin' and p_role = 'admin' then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if v_cible.role = 'owner' and (
    select count(*) from public.membres_agence
    where agence_id = v_cible.agence_id and role = 'owner' and actif and id <> v_cible.id
  ) = 0 then
    raise exception 'L''agence doit garder au moins un propriétaire.' using errcode = '23514';
  end if;
  if v_cible.role = p_role then
    return;
  end if;

  update public.membres_agence set role = p_role where id = p_membre;
  insert into public.historique_roles (agence_id, membre_user_id, action, role_avant, role_apres, actif_apres, auteur_id)
    values (v_cible.agence_id, v_cible.user_id, 'role', v_cible.role, p_role, v_cible.actif, auth.uid());
end;
$$;

create or replace function public.definir_acces_membre(p_membre uuid, p_actif boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cible public.membres_agence%rowtype;
begin
  select * into v_cible from public.membres_agence where id = p_membre for update;
  if v_cible.id is null or p_actif is null or not public.peut_gerer(v_cible) then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if not p_actif and v_cible.role = 'owner' and (
    select count(*) from public.membres_agence
    where agence_id = v_cible.agence_id and role = 'owner' and actif and id <> v_cible.id
  ) = 0 then
    raise exception 'L''agence doit garder au moins un propriétaire.' using errcode = '23514';
  end if;
  if v_cible.actif = p_actif then
    return;
  end if;

  update public.membres_agence
  set actif = p_actif,
      desactive_le = case when p_actif then null else now() end,
      desactive_par = case when p_actif then null else auth.uid() end
  where id = p_membre;
  insert into public.historique_roles (agence_id, membre_user_id, action, role_avant, role_apres, actif_apres, auteur_id)
    values (v_cible.agence_id, v_cible.user_id, case when p_actif then 'reactivation' else 'desactivation' end,
            v_cible.role, v_cible.role, p_actif, auth.uid());
end;
$$;

-- Transfert de propriété : un OWNER donne le rôle owner à un membre actif et devient admin.
create or replace function public.transferer_propriete(p_membre uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cible public.membres_agence%rowtype;
begin
  select * into v_cible from public.membres_agence where id = p_membre for update;
  if v_cible.id is null or not v_cible.actif or v_cible.user_id = auth.uid()
     or public.mon_role(v_cible.agence_id) is distinct from 'owner' then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;

  update public.membres_agence set role = 'owner' where id = v_cible.id;
  update public.membres_agence set role = 'admin'
  where agence_id = v_cible.agence_id and user_id = auth.uid();
  insert into public.historique_roles (agence_id, membre_user_id, action, role_avant, role_apres, actif_apres, auteur_id) values
    (v_cible.agence_id, v_cible.user_id, 'transfert', v_cible.role, 'owner', true, auth.uid()),
    (v_cible.agence_id, auth.uid(), 'transfert', 'owner', 'admin', true, auth.uid());
end;
$$;

revoke execute on function public.creer_agence(text) from public, anon;
revoke execute on function public.inviter_membre(uuid, text, text) from public, anon;
revoke execute on function public.revoquer_invitation(uuid) from public, anon;
revoke execute on function public.accepter_invitation(text) from public, anon;
revoke execute on function public.peut_gerer(public.membres_agence) from public, anon;
revoke execute on function public.changer_role(uuid, text) from public, anon;
revoke execute on function public.definir_acces_membre(uuid, boolean) from public, anon;
revoke execute on function public.transferer_propriete(uuid) from public, anon;
grant execute on function public.creer_agence(text) to authenticated;
grant execute on function public.inviter_membre(uuid, text, text) to authenticated;
grant execute on function public.revoquer_invitation(uuid) to authenticated;
grant execute on function public.accepter_invitation(text) to authenticated;
grant execute on function public.changer_role(uuid, text) to authenticated;
grant execute on function public.definir_acces_membre(uuid, boolean) to authenticated;
grant execute on function public.transferer_propriete(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Inscription : on crée le profil, et une agence seulement si un nom d'agence
-- a été saisi (un employé invité s'inscrit sans créer d'agence).
-- ─────────────────────────────────────────────────────────────
create or replace function public.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom text := left(trim(coalesce(new.raw_user_meta_data ->> 'nom_agence', '')), 120);
  v_agence uuid;
begin
  insert into public.profils (user_id, nom_agence)
  values (new.id, case when char_length(v_nom) >= 2 then v_nom end)
  on conflict (user_id) do nothing;

  if char_length(v_nom) >= 2 then
    insert into public.agences (nom_commercial, cree_par) values (v_nom, new.id) returning id into v_agence;
    insert into public.membres_agence (agence_id, user_id, role) values (v_agence, new.id, 'owner');
    insert into public.historique_roles (agence_id, membre_user_id, action, role_apres, actif_apres, auteur_id)
      values (v_agence, new.id, 'ajout', 'owner', true, new.id);
    update public.profils set agence_active_id = v_agence where user_id = new.id;
  end if;
  return new;
end;
$$;

revoke execute on function public.creer_profil() from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────
-- Reprise des comptes existants : une agence par profil, son compte en est OWNER.
-- ─────────────────────────────────────────────────────────────
do $$
declare
  r record;
  v_agence uuid;
begin
  for r in select p.user_id, p.nom_agence, p.plan, p.whatsapp_agence from public.profils p
           where not exists (select 1 from public.membres_agence m where m.user_id = p.user_id)
  loop
    -- Le numéro WhatsApp saisi dans les paramètres (0004) devient le téléphone de l'agence.
    insert into public.agences (nom_commercial, telephone, plan_id, cree_par, cree_le)
    values (coalesce(r.nom_agence, 'Mon agence'), r.whatsapp_agence,
            case r.plan when 'pro' then 'agence' else 'decouverte' end, r.user_id, now())
    returning id into v_agence;
    insert into public.membres_agence (agence_id, user_id, role) values (v_agence, r.user_id, 'owner');
    insert into public.historique_roles (agence_id, membre_user_id, action, role_apres, actif_apres, auteur_id)
      values (v_agence, r.user_id, 'ajout', 'owner', true, r.user_id);
    update public.profils set agence_active_id = v_agence where user_id = r.user_id;
  end loop;
end;
$$;

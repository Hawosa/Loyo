-- 0006 · Les données métier appartiennent à l'AGENCE (et non plus à un compte)
--
-- Pour les 7 tables métier (proprietaires, biens, locataires, baux, echeances,
-- paiements_loyer, photos_biens) :
--   1. ajout de agence_id, rempli à partir du compte qui avait créé la ligne ;
--   2. clés étrangères composées (x_id, agence_id) : la base refuse de relier
--      deux agences, même avec une requête fabriquée ;
--   3. suppressions en cascade remplacées par RESTRICT : l'historique financier
--      ne peut plus disparaître en supprimant un bien ou un bail ;
--   4. user_id devient l'AUTEUR de la ligne (traçabilité), forcé par la base ;
--   5. nouvelles politiques RLS : membre actif + permission (voir 0005) ;
--   6. nouvelles colonnes (commune, référence, caution, archivage…) et
--      nouvelles valeurs (types de biens, moyens de paiement Wave / Orange Money).
-- Aucune ligne existante n'est supprimée.

create extension if not exists btree_gist with schema extensions;

-- ─────────────────────────────────────────────────────────────
-- 1. agence_id : ajout et reprise des données existantes.
-- Chaque compte existant possède exactement une agence (créée par 0005).
-- ─────────────────────────────────────────────────────────────
do $$
declare
  t text;
  v_orphelines bigint;
begin
  foreach t in array array['proprietaires', 'biens', 'locataires', 'baux', 'echeances', 'paiements_loyer']
  loop
    execute format('alter table public.%I add column agence_id uuid references public.agences', t);
    execute format(
      'update public.%I x set agence_id = m.agence_id
         from public.membres_agence m
        where m.user_id = x.user_id and m.role = ''owner''', t);
    execute format('select count(*) from public.%I where agence_id is null', t) into v_orphelines;
    if v_orphelines > 0 then
      raise exception 'Reprise impossible : % ligne(s) de % sans agence.', v_orphelines, t;
    end if;
    execute format('alter table public.%I alter column agence_id set not null', t);
    execute format('alter table public.%I alter column agence_id set default public.agence_par_defaut()', t);
    execute format('alter table public.%I add constraint %I unique (id, agence_id)', t, t || '_id_agence_key');
    execute format('create index %I on public.%I (agence_id)', t || '_agence_idx', t);
  end loop;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 2. Les anciennes clés (x_id, user_id) sont remplacées par (x_id, agence_id).
-- Plus aucune cascade : RESTRICT partout entre tables métier.
-- ─────────────────────────────────────────────────────────────
alter table public.biens drop constraint biens_proprietaire_id_user_id_fkey;
alter table public.baux drop constraint baux_bien_id_user_id_fkey;
alter table public.baux drop constraint baux_locataire_id_user_id_fkey;
alter table public.echeances drop constraint echeances_bail_id_user_id_fkey;
alter table public.paiements_loyer drop constraint paiements_loyer_echeance_id_user_id_fkey;

alter table public.biens add constraint biens_proprietaire_fkey
  foreign key (proprietaire_id, agence_id) references public.proprietaires (id, agence_id) on delete restrict;
alter table public.baux add constraint baux_bien_fkey
  foreign key (bien_id, agence_id) references public.biens (id, agence_id) on delete restrict;
alter table public.baux add constraint baux_locataire_fkey
  foreign key (locataire_id, agence_id) references public.locataires (id, agence_id) on delete restrict;
alter table public.echeances add constraint echeances_bail_fkey
  foreign key (bail_id, agence_id) references public.baux (id, agence_id) on delete restrict;
alter table public.paiements_loyer add constraint paiements_echeance_fkey
  foreign key (echeance_id, agence_id) references public.echeances (id, agence_id) on delete restrict;

drop index public.biens_proprietaire_idx;
drop index public.baux_bien_idx;
drop index public.baux_locataire_idx;
drop index public.echeances_bail_idx;
drop index public.echeances_mois_idx;
drop index public.paiements_echeance_idx;
create index biens_proprietaire_idx on public.biens (proprietaire_id, agence_id);
create index baux_bien_idx on public.baux (bien_id, agence_id);
create index baux_locataire_idx on public.baux (locataire_id, agence_id);
create index echeances_bail_idx on public.echeances (bail_id, agence_id);
create index echeances_mois_idx on public.echeances (agence_id, mois);
create index paiements_echeance_idx on public.paiements_loyer (echeance_id, agence_id);

-- ─────────────────────────────────────────────────────────────
-- 3. user_id = auteur. Supprimer le compte d'un employé ne doit JAMAIS
-- effacer les données de l'agence : on garde la ligne, l'auteur devient vide.
-- La base remplit l'auteur elle-même (impossible de signer au nom d'un autre).
-- ─────────────────────────────────────────────────────────────
do $$
declare
  t text;
begin
  foreach t in array array['proprietaires', 'biens', 'locataires', 'baux', 'echeances', 'paiements_loyer']
  loop
    execute format('alter table public.%I drop constraint %I', t, t || '_user_id_fkey');
    execute format('alter table public.%I alter column user_id drop not null', t);
    execute format('alter table public.%I add constraint %I foreign key (user_id) references auth.users on delete set null', t, t || '_user_id_fkey');
    execute format('comment on column public.%I.user_id is %L', t, 'Auteur de la ligne (rempli par la base).');
  end loop;
end;
$$;

create or replace function public.fixer_auteur()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- Les tâches internes (sans session) gardent la valeur fournie.
    new.user_id := coalesce(auth.uid(), new.user_id);
  else
    -- On ne change ni l'auteur ni l'agence d'une ligne existante.
    new.user_id := old.user_id;
    new.agence_id := old.agence_id;
  end if;
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['proprietaires', 'biens', 'locataires', 'baux', 'echeances', 'paiements_loyer']
  loop
    execute format('create trigger fixer_auteur before insert or update on public.%I for each row execute function public.fixer_auteur()', t);
  end loop;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 4. Nouvelles colonnes et valeurs (cahier des charges, modules B à G).
-- ─────────────────────────────────────────────────────────────
alter table public.proprietaires
  add column adresse text check (adresse is null or char_length(adresse) <= 200),
  add column notes text check (notes is null or char_length(notes) <= 2000),
  add column archive_le timestamptz;
comment on column public.proprietaires.pays is 'Pays de résidence du propriétaire.';

alter table public.biens drop constraint biens_type_check;
alter table public.biens
  add constraint biens_type_check
    check (type in ('studio', 'appartement', 'villa', 'maison', 'magasin', 'bureau', 'terrain', 'autre')),
  alter column ville set default 'Dakar',
  add column reference text check (reference is null or char_length(reference) between 1 and 30),
  add column commune text check (commune is null or char_length(commune) <= 80),
  add column description text check (description is null or char_length(description) <= 2000),
  add column nb_pieces smallint check (nb_pieces is null or nb_pieces between 0 and 50),
  add column surface_m2 integer check (surface_m2 is null or surface_m2 between 1 and 1000000),
  add column etat text not null default 'disponible' check (etat in ('disponible', 'maintenance', 'indisponible')),
  add column loyer_prevu integer check (loyer_prevu is null or (loyer_prevu > 0 and loyer_prevu <= 100000000)),
  add column archive_le timestamptz;
create unique index biens_reference_unique on public.biens (agence_id, lower(reference)) where reference is not null;

alter table public.locataires
  add column email text check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  add column adresse text check (adresse is null or char_length(adresse) <= 200),
  add column date_entree date,
  add column notes text check (notes is null or char_length(notes) <= 2000),
  add column archive_le timestamptz;

alter table public.baux
  add column caution integer not null default 0 check (caution >= 0 and caution <= 1000000000),
  add column caution_restituee integer check (caution_restituee is null or caution_restituee >= 0),
  add column notes text check (notes is null or char_length(notes) <= 2000),
  add column termine_le timestamptz,
  add column termine_par uuid references auth.users on delete set null,
  add column motif_fin text check (motif_fin is null or char_length(motif_fin) <= 500),
  add constraint baux_caution_rendue_max check (caution_restituee is null or caution_restituee <= caution);

-- Un bien n'a jamais deux baux sur des périodes qui se chevauchent (fin vide = sans fin).
-- agence_id fait partie de la contrainte : une autre agence ne peut rien apprendre
-- des baux d'un bien qui ne lui appartient pas.
drop index public.baux_un_actif_par_bien;
alter table public.baux add constraint baux_sans_chevauchement
  exclude using gist (agence_id with =, bien_id with =, daterange(debut, fin, '[]') with &&);

-- Moyens de paiement : 'mobile_money' est conservé pour l'historique mais n'est plus proposé.
alter table public.paiements_loyer drop constraint paiements_loyer_moyen_check;
alter table public.paiements_loyer add constraint paiements_loyer_moyen_check
  check (moyen in ('especes', 'wave', 'orange_money', 'virement', 'cheque', 'autre', 'avance', 'mobile_money'));

-- ─────────────────────────────────────────────────────────────
-- 5. RLS : on remplace « la ligne m'appartient » par « je suis membre actif
-- de l'agence de la ligne, avec la permission ».
-- Aucune politique DELETE sur baux, échéances et paiements : l'historique
-- financier ne se supprime pas. Biens, propriétaires, locataires : suppression
-- possible seulement sans historique (les clés RESTRICT refusent sinon) ;
-- l'application propose l'archivage.
-- Pas de politique UPDATE sur échéances et paiements (montants figés).
-- ─────────────────────────────────────────────────────────────
do $$
declare
  t text;
  op text;
begin
  foreach t in array array['proprietaires', 'biens', 'locataires', 'baux', 'echeances', 'paiements_loyer']
  loop
    foreach op in array array['select', 'insert', 'update', 'delete']
    loop
      execute format('drop policy %I on public.%I', t || '_' || op, t);
    end loop;
  end loop;
end;
$$;

-- Lecture
create policy proprietaires_lecture on public.proprietaires for select to authenticated
  using ((select public.a_la_permission(agence_id, 'proprietaires.voir')));
create policy biens_lecture on public.biens for select to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.voir')));
create policy locataires_lecture on public.locataires for select to authenticated
  using ((select public.a_la_permission(agence_id, 'locataires.voir')));
create policy baux_lecture on public.baux for select to authenticated
  using ((select public.a_la_permission(agence_id, 'baux.voir')));
create policy echeances_lecture on public.echeances for select to authenticated
  using ((select public.a_la_permission(agence_id, 'echeances.voir')));
create policy paiements_lecture on public.paiements_loyer for select to authenticated
  using ((select public.a_la_permission(agence_id, 'paiements.voir')));

-- Création
create policy proprietaires_creation on public.proprietaires for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'proprietaires.creer')));
create policy biens_creation on public.biens for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'biens.creer')));
create policy locataires_creation on public.locataires for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'locataires.creer')));
create policy baux_creation on public.baux for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'baux.creer')));
create policy echeances_creation on public.echeances for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'baux.creer')));
create policy paiements_creation on public.paiements_loyer for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'paiements.creer')));

-- Modification
create policy proprietaires_modification on public.proprietaires for update to authenticated
  using ((select public.a_la_permission(agence_id, 'proprietaires.modifier')))
  with check ((select public.a_la_permission(agence_id, 'proprietaires.modifier')));
create policy biens_modification on public.biens for update to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.modifier')))
  with check ((select public.a_la_permission(agence_id, 'biens.modifier')));
create policy locataires_modification on public.locataires for update to authenticated
  using ((select public.a_la_permission(agence_id, 'locataires.modifier')))
  with check ((select public.a_la_permission(agence_id, 'locataires.modifier')));
create policy baux_modification on public.baux for update to authenticated
  using ((select public.a_la_permission(agence_id, 'baux.terminer')))
  with check ((select public.a_la_permission(agence_id, 'baux.terminer')));

-- Suppression (sans historique seulement, garanti par les clés RESTRICT)
create policy proprietaires_suppression on public.proprietaires for delete to authenticated
  using ((select public.a_la_permission(agence_id, 'proprietaires.archiver')));
create policy biens_suppression on public.biens for delete to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.archiver')));
create policy locataires_suppression on public.locataires for delete to authenticated
  using ((select public.a_la_permission(agence_id, 'locataires.archiver')));

-- Défense supplémentaire au niveau des droits SQL.
revoke update, delete on public.echeances, public.paiements_loyer from authenticated;
revoke delete on public.baux from authenticated;

-- Le montant et les dates d'un bail ne changent plus une fois créé (on termine le
-- bail et on en crée un nouveau). Seuls la fin, la caution rendue et les notes changent.
revoke update on public.baux from authenticated;
grant update (fin, caution_restituee, notes, termine_le, termine_par, motif_fin) on public.baux to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 6. Limite de biens du plan, vérifiée par la base (même en cas de clics simultanés).
-- ─────────────────────────────────────────────────────────────
create or replace function public.verifier_limite_biens()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limite integer;
  v_nombre integer;
begin
  -- Verrou sur l'agence : deux créations simultanées passent l'une après l'autre.
  select p.limite_biens into v_limite
  from public.agences a join public.plans p on p.id = a.plan_id
  where a.id = new.agence_id
  for update of a;
  if v_limite is null then
    return new;
  end if;
  select count(*) into v_nombre from public.biens where agence_id = new.agence_id and archive_le is null;
  if v_nombre >= v_limite then
    raise exception 'Limite de % biens atteinte pour ce plan.', v_limite using errcode = 'P0001', hint = 'limite_plan';
  end if;
  return new;
end;
$$;
revoke execute on function public.verifier_limite_biens() from public, anon, authenticated;
create trigger limite_biens before insert on public.biens
  for each row execute function public.verifier_limite_biens();

-- ─────────────────────────────────────────────────────────────
-- 7. Date du jour à Dakar (Africa/Dakar, UTC+0), utilisée pour les statuts.
-- ─────────────────────────────────────────────────────────────
create or replace function public.aujourdhui_dakar()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Africa/Dakar')::date
$$;

-- ─────────────────────────────────────────────────────────────
-- 8. Vue des échéances : jointures par agence (et non plus par auteur),
-- contre-écritures comprises (voir 0007), statut calculé à la date de Dakar.
-- ─────────────────────────────────────────────────────────────
drop view public.vue_echeances;
create view public.vue_echeances
with (security_invoker = true)
as
select
  e.id,
  e.agence_id,
  e.user_id,
  e.bail_id,
  e.mois,
  e.montant_du,
  e.date_limite,
  b.bien_id,
  bi.nom as bien_nom,
  bi.quartier as bien_quartier,
  bi.adresse as bien_adresse,
  bi.ville as bien_ville,
  b.locataire_id,
  l.nom_complet as locataire_nom,
  l.telephone as locataire_telephone,
  bi.proprietaire_id,
  p.nom_complet as proprietaire_nom,
  coalesce(pa.total, 0)::integer as total_paye,
  greatest(e.montant_du - coalesce(pa.total, 0), 0)::integer as reste_du,
  case
    when coalesce(pa.total, 0) >= e.montant_du then 'payee'
    when e.date_limite < public.aujourdhui_dakar() then 'en_retard'
    when coalesce(pa.total, 0) > 0 then 'partielle'
    else 'a_venir'
  end as statut
from public.echeances e
join public.baux b on b.id = e.bail_id and b.agence_id = e.agence_id
join public.biens bi on bi.id = b.bien_id and bi.agence_id = e.agence_id
join public.locataires l on l.id = b.locataire_id and l.agence_id = e.agence_id
join public.proprietaires p on p.id = bi.proprietaire_id and p.agence_id = e.agence_id
left join lateral (
  select sum(pl.montant) as total
  from public.paiements_loyer pl
  where pl.echeance_id = e.id and pl.agence_id = e.agence_id
) pa on true;

revoke all on public.vue_echeances from anon;

-- ─────────────────────────────────────────────────────────────
-- 9. Génération des échéances : pour les agences où la personne peut créer des baux.
-- (0010 la remplacera par une tâche planifiée ; elle reste appelable en attendant.)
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
  if auth.uid() is null or p_mois is null then
    return 0;
  end if;
  -- Jamais plus d'un mois dans le futur.
  if v_mois > (date_trunc('month', public.aujourdhui_dakar()) + interval '1 month')::date then
    return 0;
  end if;

  insert into public.echeances (agence_id, bail_id, mois, montant_du, date_limite)
  select b.agence_id, b.id, v_mois, b.loyer_mensuel, v_mois + (b.jour_echeance - 1)
  from public.baux b
  where public.a_la_permission(b.agence_id, 'baux.creer')
    and b.debut <= v_fin_mois
    and (b.fin is null or b.fin >= v_mois)
  on conflict (bail_id, mois) do nothing;

  get diagnostics v_nombre = row_count;
  return v_nombre;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- 10. Rapport public : jointures par agence, nom commercial de l'agence.
-- (0008 ajoutera les jetons hachés, l'expiration et la révocation.)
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
    select p.id, p.agence_id, p.nom_complet
    from public.proprietaires p
    join public.agences a on a.id = p.agence_id and a.archive_le is null
    where p_jeton is not null
      and p_mois is not null
      and char_length(p_jeton) >= 32
      and p.jeton_rapport = p_jeton
      and p.archive_le is null
  ),
  lignes as (
    select
      bi.nom as bien_nom,
      bi.quartier,
      coalesce(e.montant_du, ba.loyer_mensuel) as montant_du,
      coalesce(e.date_limite, m.debut + (ba.jour_echeance - 1)) as date_limite,
      coalesce((
        select sum(pl.montant) from public.paiements_loyer pl
        where pl.echeance_id = e.id and pl.agence_id = e.agence_id
      ), 0)::integer as total_paye,
      (e.id is not null or ba.id is not null) as occupe
    from proprio pr
    cross join mois m
    join public.biens bi on bi.proprietaire_id = pr.id and bi.agence_id = pr.agence_id
    left join lateral (
      select b.* from public.baux b
      where b.bien_id = bi.id and b.agence_id = bi.agence_id
        and b.debut <= m.fin and (b.fin is null or b.fin >= m.debut)
      order by b.debut desc
      limit 1
    ) ba on true
    left join public.echeances e
      on e.bail_id = ba.id and e.agence_id = ba.agence_id and e.mois = m.debut
  )
  select
    pr.nom_complet,
    a.nom_commercial,
    l.bien_nom,
    l.quartier,
    case when l.occupe then l.montant_du end,
    case when l.occupe then l.total_paye end,
    case
      when l.bien_nom is null then null
      when not l.occupe then 'vacant'
      when l.total_paye >= l.montant_du then 'payee'
      when l.date_limite < public.aujourdhui_dakar() then 'en_retard'
      when l.total_paye > 0 then 'partielle'
      else 'a_venir'
    end
  from proprio pr
  join public.agences a on a.id = pr.agence_id
  left join lignes l on true
  order by l.bien_nom nulls first;
$$;

revoke execute on function public.rapport_proprietaire(text, date) from public;
grant execute on function public.rapport_proprietaire(text, date) to anon, authenticated;
revoke execute on function public.fixer_auteur() from public, anon, authenticated;
revoke execute on function public.aujourdhui_dakar() from public, anon;
grant execute on function public.aujourdhui_dakar() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 11. Photos des biens (0003) : rattachées à l'agence du bien.
-- Les fichiers restent rangés par bien : aucun fichier n'est déplacé.
-- ─────────────────────────────────────────────────────────────
alter table public.photos_biens add column agence_id uuid references public.agences;
update public.photos_biens ph set agence_id = b.agence_id from public.biens b where b.id = ph.bien_id;
alter table public.photos_biens
  alter column agence_id set not null,
  alter column agence_id set default public.agence_par_defaut(),
  drop constraint photos_biens_bien_id_user_id_fkey,
  add constraint photos_biens_bien_fkey
    foreign key (bien_id, agence_id) references public.biens (id, agence_id) on delete cascade,
  drop constraint photos_biens_user_id_fkey,
  alter column user_id drop not null,
  add constraint photos_biens_user_id_fkey foreign key (user_id) references auth.users on delete set null;
drop index public.photos_biens_bien_idx;
create index photos_biens_bien_idx on public.photos_biens (bien_id, agence_id);
create trigger fixer_auteur before insert or update on public.photos_biens
  for each row execute function public.fixer_auteur();

drop policy photos_biens_select on public.photos_biens;
drop policy photos_biens_insert on public.photos_biens;
drop policy photos_biens_update on public.photos_biens;
drop policy photos_biens_delete on public.photos_biens;
create policy photos_biens_lecture on public.photos_biens for select to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.voir')));
create policy photos_biens_creation on public.photos_biens for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'biens.modifier')));
create policy photos_biens_modification on public.photos_biens for update to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.modifier')))
  with check ((select public.a_la_permission(agence_id, 'biens.modifier')));
create policy photos_biens_suppression on public.photos_biens for delete to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.modifier')));

-- Fichiers : accès selon l'agence du bien dont le dossier porte l'identifiant.
drop policy photos_biens_fichiers_select on storage.objects;
drop policy photos_biens_fichiers_insert on storage.objects;
drop policy photos_biens_fichiers_delete on storage.objects;
create policy photos_biens_fichiers_select on storage.objects for select to authenticated
  using (
    bucket_id = 'photos-biens'
    and exists (
      select 1 from public.biens b
      where b.id::text = (storage.foldername(name))[1]
        and public.a_la_permission(b.agence_id, 'biens.voir')
    )
  );
create policy photos_biens_fichiers_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos-biens'
    and exists (
      select 1 from public.biens b
      where b.id::text = (storage.foldername(name))[1]
        and public.a_la_permission(b.agence_id, 'biens.modifier')
    )
  );
create policy photos_biens_fichiers_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'photos-biens'
    and exists (
      select 1 from public.biens b
      where b.id::text = (storage.foldername(name))[1]
        and public.a_la_permission(b.agence_id, 'biens.modifier')
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 12. Numéro WhatsApp de l'agence pour le rapport public (0004) :
-- lu désormais dans agences.telephone.
-- ─────────────────────────────────────────────────────────────
create or replace function public.whatsapp_agence_rapport(p_jeton text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.telephone
  from public.proprietaires p
  join public.agences a on a.id = p.agence_id and a.archive_le is null
  where p_jeton is not null
    and char_length(p_jeton) >= 32
    and p.jeton_rapport = p_jeton
    and p.archive_le is null
  limit 1;
$$;

-- ─────────────────────────────────────────────────────────────
-- 13. Passerelle temporaire : tant que l'application modifie encore le nom et
-- le numéro WhatsApp dans profils (écran « Paramètres » actuel), on recopie
-- ces valeurs dans l'agence dont la personne est OWNER. À retirer quand
-- l'écran Paramètres écrira directement dans agences (phase 4).
-- ─────────────────────────────────────────────────────────────
create or replace function public.recopier_profil_vers_agence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.agences a
  set nom_commercial = coalesce(new.nom_agence, a.nom_commercial),
      telephone = new.whatsapp_agence
  where a.id = (
    select m.agence_id from public.membres_agence m
    where m.user_id = new.user_id and m.role = 'owner' and m.actif
      and m.agence_id = coalesce(new.agence_active_id, m.agence_id)
    order by m.cree_le
    limit 1
  );
  return new;
end;
$$;
revoke execute on function public.recopier_profil_vers_agence() from public, anon, authenticated;
create trigger recopier_vers_agence after update of nom_agence, whatsapp_agence on public.profils
  for each row execute function public.recopier_profil_vers_agence();

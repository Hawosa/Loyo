-- 0007 · Paiements traçables
--
-- Un paiement enregistré ne se modifie ni ne se supprime plus jamais.
-- Pour corriger une erreur, on enregistre une ANNULATION (contre-écriture) :
-- une ligne de montant négatif, liée au paiement annulé, avec un motif et son auteur.
-- Le solde d'une échéance = somme de toutes ses lignes (paiements et annulations).
--
-- La base vérifie aussi, à l'abri des doubles clics, que le total payé ne
-- dépasse jamais le montant dû.

alter table public.paiements_loyer drop constraint paiements_loyer_montant_check;

alter table public.paiements_loyer
  add column reference text check (reference is null or char_length(reference) <= 100),
  add column annule_paiement_id uuid,
  add column motif text check (motif is null or char_length(motif) between 3 and 500),
  add constraint paiements_montant_check check (montant <> 0 and abs(montant) <= 100000000),
  -- Un montant négatif est toujours une annulation motivée, et inversement.
  add constraint paiements_annulation_check check (
    (montant > 0 and annule_paiement_id is null and motif is null)
    or (montant < 0 and annule_paiement_id is not null and motif is not null)
  ),
  -- L'annulation vise un paiement de la même agence.
  add constraint paiements_annulation_fkey
    foreign key (annule_paiement_id, agence_id) references public.paiements_loyer (id, agence_id) on delete restrict;

-- Un paiement ne peut être annulé qu'une seule fois.
create unique index paiements_une_annulation on public.paiements_loyer (annule_paiement_id)
  where annule_paiement_id is not null;

comment on column public.paiements_loyer.user_id is 'Personne qui a enregistré l''opération (remplie par la base).';

-- ─────────────────────────────────────────────────────────────
-- Contrôle à chaque insertion (paiement ou annulation).
-- Verrou par échéance : deux encaissements simultanés passent l'un après l'autre.
-- ─────────────────────────────────────────────────────────────
create or replace function public.controler_paiement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_du integer;
  v_paye integer;
  v_origine public.paiements_loyer%rowtype;
begin
  perform pg_advisory_xact_lock(hashtext('paiement:' || new.echeance_id::text));

  select e.montant_du into v_du
  from public.echeances e
  where e.id = new.echeance_id and e.agence_id = new.agence_id;
  if v_du is null then
    raise exception 'Échéance introuvable.' using errcode = '23503';
  end if;

  if new.paye_le > public.aujourdhui_dakar() then
    raise exception 'La date du paiement ne peut pas être dans le futur.' using errcode = '23514';
  end if;

  if new.montant < 0 then
    select * into v_origine from public.paiements_loyer
    where id = new.annule_paiement_id and agence_id = new.agence_id;
    if v_origine.id is null or v_origine.montant <= 0
       or v_origine.echeance_id <> new.echeance_id or new.montant <> -v_origine.montant then
      raise exception 'Annulation invalide : elle doit reprendre exactement le paiement annulé.' using errcode = '23514';
    end if;
    return new;
  end if;

  select coalesce(sum(montant), 0) into v_paye
  from public.paiements_loyer where echeance_id = new.echeance_id and agence_id = new.agence_id;
  if v_paye + new.montant > v_du then
    raise exception 'Le montant dépasse le reste dû (% FCFA).', v_du - v_paye using errcode = '23514', hint = 'reste_du';
  end if;
  return new;
end;
$$;
revoke execute on function public.controler_paiement() from public, anon, authenticated;

create trigger controler_paiement before insert on public.paiements_loyer
  for each row execute function public.controler_paiement();

-- ─────────────────────────────────────────────────────────────
-- Fonctions appelées par l'application.
-- SECURITY INVOKER : la RLS et les permissions de la personne s'appliquent.
-- ─────────────────────────────────────────────────────────────
create or replace function public.enregistrer_paiement(
  p_echeance uuid,
  p_montant integer,
  p_paye_le date,
  p_moyen text,
  p_reference text default null,
  p_note text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_agence uuid;
  v_id uuid;
begin
  select agence_id into v_agence from public.echeances where id = p_echeance;
  if v_agence is null or not public.a_la_permission(v_agence, 'paiements.creer') then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if p_moyen not in ('especes', 'wave', 'orange_money', 'virement', 'cheque', 'autre') then
    raise exception 'Moyen de paiement invalide.' using errcode = '23514';
  end if;

  insert into public.paiements_loyer (agence_id, echeance_id, montant, paye_le, moyen, reference, note)
  values (v_agence, p_echeance, p_montant, coalesce(p_paye_le, public.aujourdhui_dakar()), p_moyen,
          nullif(trim(p_reference), ''), nullif(trim(p_note), ''))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.annuler_paiement(p_paiement uuid, p_motif text)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_origine public.paiements_loyer%rowtype;
  v_id uuid;
begin
  select * into v_origine from public.paiements_loyer where id = p_paiement;
  if v_origine.id is null or not public.a_la_permission(v_origine.agence_id, 'paiements.annuler') then
    raise exception 'Action non autorisée.' using errcode = '42501';
  end if;
  if v_origine.montant <= 0 then
    raise exception 'Seul un paiement peut être annulé.' using errcode = '23514';
  end if;
  if char_length(trim(coalesce(p_motif, ''))) < 3 then
    raise exception 'Le motif de l''annulation est obligatoire.' using errcode = '23514';
  end if;

  insert into public.paiements_loyer
    (agence_id, echeance_id, montant, paye_le, moyen, annule_paiement_id, motif, note)
  values
    (v_origine.agence_id, v_origine.echeance_id, -v_origine.montant, public.aujourdhui_dakar(),
     v_origine.moyen, v_origine.id, trim(p_motif), null)
  returning id into v_id;
  return v_id;
exception
  when unique_violation then
    raise exception 'Ce paiement a déjà été annulé.' using errcode = '23505';
end;
$$;

revoke execute on function public.enregistrer_paiement(uuid, integer, date, text, text, text) from public, anon;
revoke execute on function public.annuler_paiement(uuid, text) from public, anon;
grant execute on function public.enregistrer_paiement(uuid, integer, date, text, text, text) to authenticated;
grant execute on function public.annuler_paiement(uuid, text) to authenticated;

-- Une annulation passe par annuler_paiement (permission plus stricte que l'encaissement).
drop policy paiements_creation on public.paiements_loyer;
create policy paiements_creation on public.paiements_loyer for insert to authenticated
  with check (
    case when montant < 0
      then (select public.a_la_permission(agence_id, 'paiements.annuler'))
      else (select public.a_la_permission(agence_id, 'paiements.creer'))
    end
  );

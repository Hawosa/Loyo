-- 0004 · Le numéro WhatsApp de chaque agence
-- Chaque agence saisit son propre numéro dans « Paramètres ».
-- Il sert dans les relances (« contactez-nous au … ») et sur le rapport
-- du propriétaire (bouton « Écrire à l'agence sur WhatsApp »).
-- Rien n'est supprimé ; la colonne est facultative.
-- Plus tard (plusieurs agences par compte), la valeur sera recopiée dans agences.telephone.

alter table public.profils
  add column whatsapp_agence text
  check (whatsapp_agence is null or whatsapp_agence ~ '^\+[1-9][0-9]{7,14}$');

-- L'agence peut modifier son nom et son numéro, jamais son plan.
grant update (nom_agence, whatsapp_agence) on public.profils to authenticated;

-- Le rapport public renvoie aussi le numéro WhatsApp de l'agence.
-- Le type de retour change : il faut supprimer puis recréer la fonction.
drop function public.rapport_proprietaire(text, date);

create function public.rapport_proprietaire(p_jeton text, p_mois date)
returns table (
  proprietaire_nom text,
  agence_nom text,
  agence_whatsapp text,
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
    pf.whatsapp_agence,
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

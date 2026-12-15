-- 0004 · Le numéro WhatsApp de chaque agence
-- Chaque agence saisit son propre numéro dans « Paramètres ».
-- Il sert dans les relances (« contactez-nous au … ») et sur le rapport
-- du propriétaire (bouton « Écrire à l'agence sur WhatsApp »).
-- Rien n'est supprimé ni remplacé ; la colonne est facultative.
-- Plus tard (plusieurs agences par compte), la valeur sera recopiée dans agences.telephone.

alter table public.profils
  add column whatsapp_agence text
  check (whatsapp_agence is null or whatsapp_agence ~ '^\+[1-9][0-9]{7,14}$');

-- L'agence peut modifier son nom et son numéro, jamais son plan.
grant update (nom_agence, whatsapp_agence) on public.profils to authenticated;

-- Pour le rapport public : le numéro WhatsApp de l'agence qui a émis le lien.
-- Même règle que rapport_proprietaire : jeton d'au moins 32 caractères, sinon rien.
create function public.whatsapp_agence_rapport(p_jeton text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select pf.whatsapp_agence
  from public.proprietaires p
  join public.profils pf on pf.user_id = p.user_id
  where p_jeton is not null
    and char_length(p_jeton) >= 32
    and p.jeton_rapport = p_jeton
  limit 1;
$$;

revoke execute on function public.whatsapp_agence_rapport(text) from public;
grant execute on function public.whatsapp_agence_rapport(text) to anon, authenticated;

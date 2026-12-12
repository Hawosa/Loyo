-- =====================================================================
-- 0003 · Index « un seul bail actif par bien », par agence
-- Le test de sécurité a montré que l'index de 0002 (bien_id seul) répondait
-- « doublon » avant que la clé étrangère composée ne refuse le bail d'une
-- autre agence : une agence pouvait ainsi deviner qu'un bien étranger est loué.
-- En incluant user_id, seule la clé étrangère composée répond.
-- La règle reste la même : un seul bail sans date de fin par bien.
-- =====================================================================

drop index public.baux_un_seul_actif_par_bien;
create unique index baux_un_seul_actif_par_bien on public.baux (bien_id, user_id) where fin is null;

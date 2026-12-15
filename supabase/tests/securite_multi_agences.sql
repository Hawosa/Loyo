-- Tests de sécurité multi-agences (docs/plan-de-tests.md).
-- À exécuter UNIQUEMENT sur une base de test : tout se passe dans une transaction
-- annulée à la fin (ROLLBACK). Résultat : un tableau n°, scénario, attendu, obtenu, verdict.
--
-- Personnes fictives :
--   A_owner, A_manager, A_viewer, A_compta, A_ancien (désactivé ensuite) : agence A
--   B_owner : agence B
--   X : membre de A (viewer) et de B (manager)

begin;

create temp table resultats (n text, scenario text, attendu text, obtenu text, verdict text) on commit drop;
grant all on resultats to authenticated, anon;

create function pg_temp.en_tant_que(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create function pg_temp.noter(p_n text, p_scenario text, p_attendu text, p_obtenu text) returns void
language sql as $$
  insert into resultats values (p_n, p_scenario, p_attendu, p_obtenu,
    case when p_attendu = p_obtenu then 'CONFORME' else 'ÉCHEC' end)
$$;

-- Personnes
insert into auth.users (id, aud, role, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'a.owner@test.invalid', '{"nom_agence":"Agence A"}'),
  ('a0000000-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'a.manager@test.invalid', '{}'),
  ('a0000000-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'a.viewer@test.invalid', '{}'),
  ('a0000000-0000-0000-0000-000000000004', 'authenticated', 'authenticated', 'a.compta@test.invalid', '{}'),
  ('a0000000-0000-0000-0000-000000000005', 'authenticated', 'authenticated', 'a.ancien@test.invalid', '{}'),
  ('b0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'b.owner@test.invalid', '{"nom_agence":"Agence B"}'),
  ('c0000000-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'x@test.invalid', '{}');

do $$
declare
  a_owner uuid := 'a0000000-0000-0000-0000-000000000001';
  a_manager uuid := 'a0000000-0000-0000-0000-000000000002';
  a_viewer uuid := 'a0000000-0000-0000-0000-000000000003';
  a_compta uuid := 'a0000000-0000-0000-0000-000000000004';
  a_ancien uuid := 'a0000000-0000-0000-0000-000000000005';
  b_owner uuid := 'b0000000-0000-0000-0000-000000000001';
  x uuid := 'c0000000-0000-0000-0000-000000000001';
  ag_a uuid; ag_b uuid;
  j text;
  p_a uuid; bien_a uuid; loc_a uuid; bail_a uuid; ech_a uuid; pai_a uuid;
  p_b uuid; bien_b uuid; loc_b uuid; jeton_b text; jeton_a text;
  m_manager uuid; m_ancien uuid; m_owner uuid;
  n int; ok boolean; v text;
begin
  -- ── Mise en place : agence A et ses membres ──────────────────
  perform pg_temp.en_tant_que(a_owner);
  ag_a := public.agence_par_defaut();
  j := public.inviter_membre(ag_a, 'a.manager@test.invalid', 'manager');
  perform pg_temp.en_tant_que(a_manager); perform public.accepter_invitation(j);
  perform pg_temp.en_tant_que(a_owner);
  j := public.inviter_membre(ag_a, 'a.viewer@test.invalid', 'viewer');
  perform pg_temp.en_tant_que(a_viewer); perform public.accepter_invitation(j);
  perform pg_temp.en_tant_que(a_owner);
  j := public.inviter_membre(ag_a, 'a.compta@test.invalid', 'accountant');
  perform pg_temp.en_tant_que(a_compta); perform public.accepter_invitation(j);
  perform pg_temp.en_tant_que(a_owner);
  j := public.inviter_membre(ag_a, 'a.ancien@test.invalid', 'manager');
  perform pg_temp.en_tant_que(a_ancien); perform public.accepter_invitation(j);
  perform pg_temp.en_tant_que(a_owner);
  j := public.inviter_membre(ag_a, 'x@test.invalid', 'viewer');
  perform pg_temp.en_tant_que(x); perform public.accepter_invitation(j);

  -- Données de A, créées par le gestionnaire (pas par l'owner)
  perform pg_temp.en_tant_que(a_manager);
  insert into public.proprietaires (nom_complet) values ('Proprio A') returning id, jeton_rapport into p_a, jeton_a;
  insert into public.biens (proprietaire_id, nom, quartier, ville) values (p_a, 'Villa A', 'Almadies', 'Dakar') returning id into bien_a;
  insert into public.locataires (nom_complet, telephone) values ('Locataire A', '+221770000001') returning id into loc_a;
  insert into public.baux (bien_id, locataire_id, loyer_mensuel, jour_echeance, debut)
    values (bien_a, loc_a, 150000, 5, date_trunc('month', current_date)::date) returning id into bail_a;
  perform public.generer_echeances(current_date);
  select id into ech_a from public.echeances where bail_id = bail_a;
  pai_a := public.enregistrer_paiement(ech_a, 50000, current_date, 'wave', 'TX-1', null);

  -- ── Agence B ─────────────────────────────────────────────────
  perform pg_temp.en_tant_que(b_owner);
  ag_b := public.agence_par_defaut();
  j := public.inviter_membre(ag_b, 'x@test.invalid', 'manager');
  perform pg_temp.en_tant_que(x); perform public.accepter_invitation(j);
  perform pg_temp.en_tant_que(b_owner);
  insert into public.proprietaires (nom_complet) values ('Proprio B') returning id, jeton_rapport into p_b, jeton_b;
  insert into public.biens (proprietaire_id, nom) values (p_b, 'Studio B') returning id into bien_b;
  insert into public.locataires (nom_complet, telephone) values ('Locataire B', '+221770000099') returning id into loc_b;

  -- ── T01 / T02 / T03 : lecture ────────────────────────────────
  perform pg_temp.en_tant_que(a_viewer);
  select count(*) into n from public.biens;
  perform pg_temp.noter('T01', 'A consulte ses biens', '1', n::text);
  perform pg_temp.en_tant_que(b_owner);
  select count(*) into n from public.biens;
  perform pg_temp.noter('T02', 'B consulte ses biens', '1', n::text);
  select (select count(*) from public.biens where agence_id = ag_a) + (select count(*) from public.proprietaires where agence_id = ag_a)
       + (select count(*) from public.locataires where agence_id = ag_a) + (select count(*) from public.baux)
       + (select count(*) from public.echeances) + (select count(*) from public.paiements_loyer)
       + (select count(*) from public.vue_echeances) + (select count(*) from public.membres_agence where agence_id = ag_a)
       + (select count(*) from public.agences where id = ag_a) + (select count(*) from public.invitations_agence where agence_id = ag_a)
    into n;
  perform pg_temp.noter('T03', 'B lit les données de A (10 tables et vues)', '0', n::text);

  -- ── T04 / T05 : modification et suppression croisées ─────────
  update public.biens set nom = 'Pirate' where id = bien_a; get diagnostics n = row_count;
  perform pg_temp.noter('T04', 'B modifie un bien de A', '0', n::text);
  delete from public.proprietaires where id = p_a; get diagnostics n = row_count;
  perform pg_temp.noter('T05', 'B supprime un propriétaire de A', '0', n::text);

  -- ── T06 : bail croisé ────────────────────────────────────────
  v := 'accepté';
  begin
    insert into public.baux (bien_id, locataire_id, loyer_mensuel, debut) values (bien_a, loc_b, 1000, current_date);
  exception when foreign_key_violation or insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T06', 'B crée un bail sur un bien de A', 'refusé', v);
  v := 'accepté';
  begin
    insert into public.biens (agence_id, proprietaire_id, nom) values (ag_a, p_a, 'Intrus');
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T06b', 'B insère un bien en se déclarant de l''agence A', 'refusé', v);

  -- ── T08 : lecteur ────────────────────────────────────────────
  perform pg_temp.en_tant_que(a_viewer);
  v := 'accepté';
  begin
    perform public.enregistrer_paiement(ech_a, 1000, current_date, 'especes');
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T08', 'Un lecteur enregistre un paiement (fonction)', 'refusé', v);
  v := 'accepté';
  begin
    insert into public.paiements_loyer (agence_id, echeance_id, montant) values (ag_a, ech_a, 1000);
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T08b', 'Un lecteur enregistre un paiement (insertion directe)', 'refusé', v);

  -- ── T09 / T12 / T13 : rôles ──────────────────────────────────
  perform pg_temp.en_tant_que(a_manager);
  select id into m_manager from public.membres_agence where user_id = a_manager and agence_id = ag_a;
  v := 'accepté';
  begin
    perform public.changer_role(m_manager, 'admin');
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T09', 'Un gestionnaire se donne le rôle ADMIN', 'refusé', v);
  v := 'accepté';
  begin
    update public.membres_agence set role = 'owner' where id = m_manager;
    get diagnostics n = row_count;
    if n = 0 then v := 'refusé'; end if;
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T09b', 'Un gestionnaire s''attribue OWNER par requête directe', 'refusé', v);

  perform pg_temp.en_tant_que(a_owner);
  perform public.changer_role((select id from public.membres_agence where user_id = a_compta and agence_id = ag_a), 'admin');
  perform pg_temp.en_tant_que(a_compta); -- désormais admin
  select id into m_owner from public.membres_agence where user_id = a_owner and agence_id = ag_a;
  v := 'accepté';
  begin
    perform public.changer_role(m_owner, 'viewer');
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T12', 'Un ADMIN rétrograde l''OWNER', 'refusé', v);
  perform pg_temp.en_tant_que(a_owner);
  perform public.changer_role((select id from public.membres_agence where user_id = a_compta and agence_id = ag_a), 'accountant');

  v := 'accepté';
  begin
    perform public.definir_acces_membre(m_owner, false);
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T13', 'Le dernier OWNER se désactive lui-même', 'refusé', v);

  -- ── T07 : membre désactivé ───────────────────────────────────
  select id into m_ancien from public.membres_agence where user_id = a_ancien and agence_id = ag_a;
  perform public.definir_acces_membre(m_ancien, false);
  perform pg_temp.en_tant_que(a_ancien);
  select count(*) into n from public.biens;
  v := n::text;
  begin
    insert into public.locataires (agence_id, nom_complet, telephone) values (ag_a, 'Fantôme', '+221770000077');
    v := v || ' / écriture acceptée';
  exception when insufficient_privilege then v := v || ' / écriture refusée';
  end;
  perform pg_temp.noter('T07', 'Un employé désactivé lit puis écrit', '0 / écriture refusée', v);

  -- ── T14 / T15 : invitations ──────────────────────────────────
  perform pg_temp.en_tant_que(a_owner);
  j := public.inviter_membre(ag_a, 'quelquun@test.invalid', 'viewer');
  perform pg_temp.en_tant_que(b_owner);
  v := 'accepté';
  begin
    perform public.accepter_invitation(j);
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T15', 'Accepter une invitation destinée à une autre adresse', 'refusé', v);
  v := 'accepté';
  begin
    perform public.accepter_invitation(repeat('0', 64));
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T14', 'Accepter avec un jeton inventé', 'refusé', v);
  select count(*) into n from public.invitations_agence where jeton_hache like '%' and agence_id = ag_a;
  perform pg_temp.noter('T14b', 'B voit les invitations de A', '0', n::text);

  -- ── T16 : membre de deux agences ─────────────────────────────
  perform pg_temp.en_tant_que(x);
  select count(distinct agence_id) into n from public.biens;
  perform pg_temp.noter('T16', 'Membre de A et B voit les biens des deux, chacun selon son rôle', '2', n::text);
  v := 'accepté';
  begin
    insert into public.biens (agence_id, proprietaire_id, nom) values (ag_a, p_a, 'Par X dans A'); -- viewer dans A
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T16b', 'Il écrit dans A où il n''est que lecteur', 'refusé', v);

  -- ── T17 : historique des rôles ───────────────────────────────
  reset role;
  select count(*) into n from public.historique_roles where agence_id = ag_a and action in ('role', 'desactivation');
  perform pg_temp.noter('T17', 'Changements de rôle et désactivation journalisés', '3', n::text);

  -- ── T18 à T21 : argent ───────────────────────────────────────
  perform pg_temp.en_tant_que(a_manager);
  perform public.enregistrer_paiement(ech_a, 100000, current_date, 'orange_money');
  select statut || ' ' || reste_du into v from public.vue_echeances where id = ech_a;
  perform pg_temp.noter('T18', 'Paiement partiel puis solde', 'payee 0', v);
  v := 'accepté';
  begin
    perform public.enregistrer_paiement(ech_a, 1, current_date, 'especes');
  exception when check_violation then v := 'refusé';
  end;
  perform pg_temp.noter('T19', 'Payer au-delà du montant dû', 'refusé', v);

  perform pg_temp.en_tant_que(a_owner);
  v := 'accepté';
  begin
    update public.paiements_loyer set montant = 1 where id = pai_a; get diagnostics n = row_count;
    if n = 0 then v := 'refusé'; end if;
  exception when insufficient_privilege then v := 'refusé';
  end;
  begin
    delete from public.paiements_loyer where id = pai_a; get diagnostics n = row_count;
    if n > 0 then v := 'accepté'; end if;
  exception when insufficient_privilege then null;
  end;
  perform pg_temp.noter('T20', 'L''OWNER modifie / supprime un paiement', 'refusé', v);

  perform pg_temp.en_tant_que(a_manager);
  v := 'accepté';
  begin
    perform public.annuler_paiement(pai_a, 'Erreur de saisie');
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T21a', 'Un gestionnaire annule un paiement', 'refusé', v);
  perform pg_temp.en_tant_que(a_compta);
  perform public.annuler_paiement(pai_a, 'Erreur de saisie');
  select statut || ' ' || reste_du into v from public.vue_echeances where id = ech_a;
  perform pg_temp.noter('T21b', 'Le comptable annule le paiement de 50 000', 'partielle 50000', replace(replace(v, 'en_retard', 'partielle'), 'a_venir', 'partielle'));
  v := 'accepté';
  begin
    perform public.annuler_paiement(pai_a, 'Deuxième fois');
  exception when unique_violation then v := 'refusé';
  end;
  perform pg_temp.noter('T21c', 'Annuler deux fois le même paiement', 'refusé', v);

  -- ── T22 / T23 : historique protégé ───────────────────────────
  perform pg_temp.en_tant_que(a_owner);
  v := 'accepté';
  begin
    delete from public.biens where id = bien_a;
  exception when foreign_key_violation then v := 'refusé';
  end;
  perform pg_temp.noter('T22', 'Supprimer un bien qui a un historique', 'refusé', v);
  v := 'accepté';
  begin
    insert into public.baux (bien_id, locataire_id, loyer_mensuel, debut)
      values (bien_a, loc_a, 1000, (date_trunc('month', current_date) + interval '1 month')::date);
  exception when exclusion_violation then v := 'refusé';
  end;
  perform pg_temp.noter('T23', 'Deuxième bail qui chevauche le premier', 'refusé', v);

  -- ── T24 / T25 : génération ───────────────────────────────────
  n := public.generer_echeances(current_date);
  perform pg_temp.noter('T24', 'Relancer la génération du mois', '0', n::text);
  n := public.generer_echeances((current_date + interval '6 months')::date);
  perform pg_temp.noter('T25', 'Générer 6 mois à l''avance', '0', n::text);

  -- ── T10 / T11 / T29 : rapport et visiteur anonyme ────────────
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  select count(*) into n from public.rapport_proprietaire(jeton_a, current_date) where bien_nom is not null;
  perform pg_temp.noter('T10', 'Rapport du propriétaire de A : ses biens seulement', '1', n::text);
  select count(*) into n from public.rapport_proprietaire(jeton_b, current_date) where bien_nom = 'Villa A';
  perform pg_temp.noter('T10b', 'Rapport du propriétaire de B montre un bien de A', '0', n::text);
  select count(*) into n from public.rapport_proprietaire(repeat('0', 64), current_date);
  perform pg_temp.noter('T11', 'Jeton inventé', '0', n::text);
  v := 'accepté';
  begin
    perform count(*) from public.agences;
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T29', 'Visiteur anonyme lit la table agences', 'refusé', v);
  v := 'accepté';
  begin
    perform public.inviter_membre(ag_a, 'pirate@test.invalid', 'admin');
  exception when insufficient_privilege then v := 'refusé';
  end;
  perform pg_temp.noter('T30', 'Visiteur anonyme appelle inviter_membre', 'refusé', v);
  reset role;
end;
$$;

select n as "n°", scenario, attendu, obtenu, verdict from resultats order by n;
select count(*) filter (where verdict = 'CONFORME') as conformes, count(*) filter (where verdict <> 'CONFORME') as echecs from resultats;

rollback;

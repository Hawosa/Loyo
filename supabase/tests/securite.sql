-- Test de sécurité de Loyo : tout est annulé à la fin (raise exception).
-- A crée ses données ; B tente de les lire, modifier, supprimer, relier ; anon teste le rapport.
do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  v_prop uuid; v_bien uuid; v_loc uuid; v_bail uuid; v_ech uuid; v_jeton text;
  v_loc_b uuid; v_prop_b uuid;
  n int; r text := E'\n';
  ok boolean;
begin
  insert into auth.users (id, aud, role, email, raw_user_meta_data) values
    (a, 'authenticated', 'authenticated', 'test-a@loyo.invalid', '{"nom_agence":"Agence A"}'),
    (b, 'authenticated', 'authenticated', 'test-b@loyo.invalid', '{"nom_agence":"Agence B"}');

  -- Agence A
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.proprietaires (nom_complet, pays) values ('Proprio A', 'France') returning id, jeton_rapport into v_prop, v_jeton;
  insert into public.biens (proprietaire_id, nom, quartier) values (v_prop, 'Villa A', 'Cocody') returning id into v_bien;
  insert into public.locataires (nom_complet, telephone) values ('Locataire A', '+2250700000001') returning id into v_loc;
  insert into public.baux (bien_id, locataire_id, loyer_mensuel, jour_echeance, debut) values (v_bien, v_loc, 150000, 5, date_trunc('month', current_date)::date) returning id into v_bail;
  n := public.generer_echeances(current_date);
  r := r || format('01 | A crée propriétaire, bien, locataire, bail, échéance | %s échéance | %s', n, case when n = 1 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  n := public.generer_echeances(current_date);
  r := r || format('02 | A relance generer_echeances | %s doublon | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  select id into v_ech from public.echeances where bail_id = v_bail;
  insert into public.paiements_loyer (echeance_id, montant, moyen) values (v_ech, 50000, 'mobile_money');
  select count(*) into n from public.vue_echeances where statut in ('partielle', 'en_retard');
  r := r || format('03 | A voit son échéance avec paiement partiel dans la vue | %s ligne | %s', n, case when n = 1 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  reset role;

  -- Agence B
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select (select count(*) from public.proprietaires) + (select count(*) from public.biens) + (select count(*) from public.locataires)
       + (select count(*) from public.baux) + (select count(*) from public.echeances) + (select count(*) from public.paiements_loyer)
       + (select count(*) from public.vue_echeances) into n;
  r := r || format('04 | B lit les 6 tables et la vue | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  update public.biens set nom = 'Pirate' where id = v_bien; get diagnostics n = row_count;
  r := r || format('05 | B modifie le bien de A | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  update public.paiements_loyer set montant = 1 where echeance_id = v_ech; get diagnostics n = row_count;
  r := r || format('06 | B modifie un paiement de A | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  delete from public.proprietaires where id = v_prop; get diagnostics n = row_count;
  r := r || format('07 | B supprime le propriétaire de A | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  delete from public.echeances where id = v_ech; get diagnostics n = row_count;
  r := r || format('08 | B supprime l''échéance de A | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  insert into public.locataires (nom_complet, telephone) values ('Locataire B', '+2250700000099') returning id into v_loc_b;
  ok := false;
  begin
    insert into public.baux (bien_id, locataire_id, loyer_mensuel, debut) values (v_bien, v_loc_b, 1000, current_date);
  exception when foreign_key_violation then ok := true;
  end;
  r := r || format('09 | B crée un bail sur le bien de A | %s | %s', case when ok then 'refusé par la base' else 'accepté' end, case when ok then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  ok := false;
  begin
    insert into public.biens (user_id, proprietaire_id, nom) values (a, v_prop, 'Intrus');
  exception when insufficient_privilege or foreign_key_violation then ok := true;
  end;
  r := r || format('10 | B insère un bien au nom de A | %s | %s', case when ok then 'refusé' else 'accepté' end, case when ok then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  ok := false;
  begin
    insert into public.paiements_loyer (echeance_id, montant) values (v_ech, 1000);
  exception when foreign_key_violation then ok := true;
  end;
  r := r || format('11 | B ajoute un paiement sur l''échéance de A | %s | %s', case when ok then 'refusé' else 'accepté' end, case when ok then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  insert into public.proprietaires (nom_complet) values ('Proprio B') returning id into v_prop_b;
  select count(*) into n from public.rapport_proprietaire((select jeton_rapport from public.proprietaires where id = v_prop_b), current_date) where bien_nom is not null;
  r := r || format('12 | Le rapport du propriétaire de B montre un bien de A | %s bien | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  reset role;

  -- Visiteur anonyme
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  select count(*) into n from public.rapport_proprietaire(v_jeton, current_date) where bien_nom = 'Villa A';
  r := r || format('13 | anon + bon jeton | %s ligne (Villa A) | %s', n, case when n = 1 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  select count(*) into n from public.rapport_proprietaire(repeat('0', 64), current_date);
  r := r || format('14 | anon + mauvais jeton | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  select count(*) into n from public.rapport_proprietaire(left(v_jeton, 20), current_date);
  r := r || format('15 | anon + début du bon jeton (< 32) | %s ligne | %s', n, case when n = 0 then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  ok := false;
  begin
    perform count(*) from public.proprietaires;
  exception when insufficient_privilege then ok := true;
  end;
  r := r || format('16 | anon lit la table proprietaires | %s | %s', case when ok then 'refusé' else 'accepté' end, case when ok then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  ok := false;
  begin
    perform public.generer_echeances(current_date);
  exception when insufficient_privilege then ok := true;
  end;
  r := r || format('17 | anon appelle generer_echeances | %s | %s', case when ok then 'refusé' else 'accepté' end, case when ok then 'CONFORME' else 'ÉCHEC' end) || E'\n';
  reset role;

  raise exception 'RESULTATS (tout est annulé) : %', r;
end;
$$;

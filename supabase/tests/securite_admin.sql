-- Tests de sécurité de 0005_espace_admin (base locale : socle_local.sql + 0001..0005 + 2 comptes de test a=admin, b=client).
\set ON_ERROR_STOP 0
select * from public.admins;
select user_id, statut, fin > now() as futur from public.abonnements order by user_id;
-- nouvel inscrit => essai
insert into auth.users(id,email) values ('00000000-0000-0000-0000-00000000000c','neuf@test.sn');
select statut, round(extract(epoch from fin-debut)/86400) as jours from public.abonnements where user_id='00000000-0000-0000-0000-00000000000c';
-- client normal
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b"}',false);
select public.est_admin() as client_est_admin;
select count(*) as client_voit_admins from public.admins;
select * from public.admin_utilisateurs();
select public.admin_activer('00000000-0000-0000-0000-00000000000b','PIRATE');
insert into public.admins values ('00000000-0000-0000-0000-00000000000b');
insert into public.journal_admin(action) values ('activer');
update public.abonnements set statut='actif';
insert into public.paiements_abonnement(user_id,plan_id,montant,reference,periode_debut,periode_fin) values (auth.uid(),'agence',0,'xx',now(),now()+interval '1 day');
update public.profils set derniere_activite=now();
select count(*) as client_voit_abonnements from public.abonnements;
select public.marquer_activite();
select public.exiger_admin();
reset role;
-- anon
set role anon;
select public.est_admin();
select public.admin_utilisateurs();
reset role;
-- admin
set role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000a"}',false);
select public.est_admin() as admin_est_admin;
select email, statut, plan_id, nb_biens, est_admin from public.admin_utilisateurs();
select public.admin_activer('00000000-0000-0000-0000-00000000000b','');
select public.admin_activer('00000000-0000-0000-0000-00000000000b','TEST-001');
select public.admin_activer('00000000-0000-0000-0000-00000000000b','TEST-001');
select statut, plan_id, round(extract(epoch from fin-now())/86400) j from public.abonnements where user_id='00000000-0000-0000-0000-00000000000b';
select public.admin_prolonger('00000000-0000-0000-0000-00000000000b','geste');
select public.admin_changer_plan('00000000-0000-0000-0000-00000000000b','decouverte');
select public.admin_suspendre('00000000-0000-0000-0000-00000000000b',null);
select email, montant, fournisseur, reference, statut from public.admin_paiements();
select action, cible_email, details from public.admin_journal();
reset role;
select user_id, derniere_activite is not null from public.profils;

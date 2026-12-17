# SALL IMMOBILIER · Architecture technique

Statut : **proposition à valider** (phase 1).

## 1. Vue d'ensemble

```
Navigateur (téléphone, ordinateur)
   │  HTTPS
   ▼
Vercel · Next.js 16 (App Router)
   ├─ src/proxy.ts ............ rafraîchit la session, redirige les visiteurs non connectés
   ├─ Pages serveur ........... lisent les données avec la session de l'utilisateur
   └─ Server Actions .......... valident les entrées, vérifient la permission, appellent la base
   │  clé publique + jeton de session de l'utilisateur
   ▼
Supabase
   ├─ Auth .................... comptes, sessions, e-mails (SMTP Resend)
   ├─ PostgreSQL .............. tables, contraintes, RLS, fonctions transactionnelles
   └─ pg_cron ................. génération mensuelle des échéances
```

**Principe central : la base de données est le dernier rempart.** Même si un bouton est mal masqué ou une Server Action oubliée, la RLS et les contraintes refusent toute opération non autorisée. L'application vérifie aussi (pour donner des messages clairs), mais elle n'est jamais la seule protection.

## 2. Choix et justifications

| Choix | Pourquoi | Conséquence |
|---|---|---|
| **Garder Next.js 16 + Supabase** | Déjà en place, fonctionne, conforme au cahier des charges. | Pas de réécriture inutile. |
| **Aucune clé secrète (`service_role`) dans l'application** | Une clé secrète contourne la RLS : si elle fuit, toutes les agences sont exposées. | Les opérations « privilégiées » (accepter une invitation, rapport public) passent par des fonctions SQL `SECURITY DEFINER` étroites et auditées. |
| **Règles sensibles dans des fonctions SQL transactionnelles** (encaisser, annuler, créer un bail, changer un rôle) | Une seule transaction = pas d'état à moitié écrit, verrous contre les doubles clics. | Un peu plus de SQL, mais testé directement dans la base. |
| **Lecture simple via le client Supabase + RLS** | Les listes et fiches n'ont pas besoin de logique complexe. | Code lisible ; la RLS filtre par agence. |
| **Agence active dans un cookie, revérifiée à chaque requête** | Un employé peut appartenir à plusieurs agences (décision du 15/12). | Le cookie n'est qu'une préférence : la base vérifie l'appartenance sur chaque ligne. |
| **pg_cron pour les échéances** | Ne plus écrire en base lors d'un simple affichage ; ne plus rater de mois. | Tâche planifiée le 1er de chaque mois à 00:05 (Dakar = UTC). |
| **Resend comme serveur d'e‑mails de Supabase Auth** | Le serveur intégré est très limité ; les invitations en dépendent. | Nécessite un nom de domaine vérifié (coût à prévoir). |
| **Second projet Supabase gratuit pour les tests** (décision du 15/12) | Tester avec des agences A et B fictives sans toucher la production. | Les migrations sont appliquées d'abord au projet de test, puis à la production après relecture. Attention : un projet gratuit se met en pause après 7 jours d'inactivité (il suffit de le relancer). |

## 3. Organisation du code (cible)

```
src/
  app/
    (site)/                 site public
    (auth)/                 connexion, inscription, mot de passe oublié
    invitation/[jeton]/     acceptation d'une invitation
    rapport/[jeton]/        rapport propriétaire public
    app/                    espace connecté (remplace /tableau-de-bord, avec redirection)
      page.tsx              tableau de bord
      biens/ proprietaires/ locataires/ baux/ echeances/ paiements/
      equipe/ parametres/
  modules/                  un dossier par domaine métier
    biens/
      actions.ts            Server Actions (minces : valider → autoriser → appeler la base)
      requetes.ts           lectures (couche d'accès aux données)
      schema.ts             validation des entrées
      composants/           composants propres au module
    proprietaires/ locataires/ baux/ echeances/ paiements/ equipe/ agence/ rapports/
  lib/
    auth/                   session, exigerMembre(permission), agence active
    permissions.ts          matrice rôle → permissions (miroir de la base, pour l'interface)
    supabase/               clients serveur et public
    format.ts               montants, dates jj/mm/aaaa, téléphones +221
    telephone.ts            normalisation Sénégal
    whatsapp.ts             liens de relance
    types.ts, database.types.ts (généré)
  components/ui/            design system (boutons, champs, tableaux, badges)
  config/                   site, plans (lecture seule), villes suggérées
supabase/
  migrations/               0001, 0002 (intouchables), puis 0003…
  tests/                    tests SQL (RLS, permissions, règles métier)
tests/
  unitaires/                Vitest
  parcours/                 Playwright (375 px, tablette, ordinateur)
docs/
```

Le déplacement de `/tableau-de-bord` vers `/app` est **facultatif** ; il sera proposé séparément. Par défaut, on garde `/tableau-de-bord`.

## 4. Le chemin d'une action (exemple : encaisser un loyer)

1. Formulaire → Server Action `encaisser(formData)`.
2. `exigerMembre("paiements.creer")` : session valide, agence active lue dans le cookie, **appartenance active vérifiée en base**, rôle autorisé. Sinon : refus.
3. Validation du schéma (montant entier > 0, date ≤ aujourd'hui à Dakar, moyen dans la liste, référence ≤ 100 caractères).
4. Appel `rpc('enregistrer_paiement', …)` : la fonction SQL verrouille l'échéance, vérifie la permission **encore une fois** côté base, vérifie le reste dû, insère le paiement et la ligne de journal, dans une seule transaction.
5. Message clair à l'utilisateur ; revalidation de la page.

## 5. Environnements

| Environnement | Supabase | Vercel | Données |
|---|---|---|---|
| Développement | Projet de test | local / préversions | Fictives |
| Test | Projet de test (gratuit) | — | Agences A et B fictives, recréées à chaque série de tests |
| Production | Projet `loyo` | `loyo-alpha.vercel.app` | Réelles uniquement |

Les préversions Vercel (une par branche) doivent pointer vers le **projet de test**, pas vers la production. Réglage à faire dans les variables d'environnement « Preview » de Vercel.

## 6. Migrations

- `0001` et `0002` ne sont jamais modifiées.
- Numérotation : `0006_agences_et_membres.sql`, `0007_agence_id_metier.sql`, `0008_paiements_tracables.sql`, `0009_jetons_rapports.sql`, `0010_journal.sql`, `0011_echeances_automatiques.sql` (proposition, voir `modele-donnees.md`).
- Chaque migration : commentée en français, appliquée d'abord au projet de test, testée, **relue et validée par Sall**, puis appliquée en production.
- Après chaque migration : régénération de `database.types.ts`.

## 7. Dépendances à ajouter (proposition)

| Outil | Rôle | Type |
|---|---|---|
| Vitest | Tests unitaires des règles métier (formatage, téléphone, calculs) | développement |
| Playwright | Tests de parcours et d'affichage (déjà disponible dans l'environnement) | développement |
| Polices Source Serif 4 + IBM Plex Sans via `next/font` | Identité visuelle | déjà dans la PR 2 |

Pas de bibliothèque de validation externe pour l'instant : la validation maison suffit et reste lisible. À réévaluer si les formulaires deviennent complexes.

## 8. Script `npm run verifier` (cible)

`lint` + `types` + `test` (Vitest) + `build`. Les tests SQL et Playwright ont leurs propres scripts (`test:base`, `test:parcours`) car ils demandent le projet de test.

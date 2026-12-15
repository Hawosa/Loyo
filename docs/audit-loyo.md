# Audit de LOYO · Phase 0 (avant SALL IMMOBILIER)

Date : 15 décembre 2026 · Auteur : Claude (audit en lecture seule, aucune modification du code, de la base ni de l'hébergement).

## 0. Comment lire ce document

Ce document décrit l'état exact de LOYO aujourd'hui, ce qu'on peut garder, et ce qu'il faut changer pour en faire SALL IMMOBILIER, un logiciel multi‑agences et multi‑employés pour le Sénégal. Chaque constat dit **où** il a été vérifié (fichier, base, commande). Rien n'a été réécrit.

Niveaux de gravité utilisés :

| Niveau | Signification |
|---|---|
| **Bloquant** | Interdit de vendre le produit tant que ce n'est pas corrigé. |
| **Important** | À corriger pendant la refonte, avant la phase pilote. |
| **Mineur** | Amélioration souhaitable, sans risque immédiat. |

## 1. Périmètre audité

| Élément | État vérifié |
|---|---|
| Branche `main` (commit `5cd5fc6`, « Loyo v1 ») | Ce qui est en ligne sur https://loyo-alpha.vercel.app |
| PR 1 · branche `claude/project-thread-8x9mc8` | Corrections mobile, nom « Sall Immobilier », logo, couleur bleu nuit. Ouverte, non fusionnée. |
| PR 2 · branche `claude/project-thread-6rdtmq` (basée sur PR 1) | Design premium du tableau de bord (vert profond, or champagne), vouvoiement. Ouverte, attend la validation de Sall. |
| Autres branches (`…ak0s8x`, `…8k8mo9`, `…10kf83`) | Anciennes tentatives, historique sans lien avec `main`. À ignorer, ne pas supprimer sans accord. |
| Base Supabase « loyo » (région Paris, eu‑west‑3) | Lecture seule : migrations, tables, RLS, conseils de sécurité, nombre de lignes. |
| Vercel (équipe « Salldesign », projet « loyo ») | Configuration lue ; le plan d'abonnement n'est pas lisible par l'API. |
| Dépôt GitHub `Hawosa/loyo` | Visibilité et branche par défaut. |

Commandes lancées : `npm ci`, `npm run verifier` (sur `main` et sur PR 2), `npm outdated`, `npm audit`.

## 2. Ce qui existe et fonctionne déjà

### 2.1 Pile technique

| Élément | Version | Commentaire |
|---|---|---|
| Next.js | 16.5.1 (16.5.2 disponible) | App Router, `src/proxy.ts` (convention Next 16), `params`/`searchParams` asynchrones respectés. |
| React | 19.3.1 | |
| TypeScript | 5.9 | Mode strict, types de la base générés (`src/lib/database.types.ts`). |
| Tailwind CSS | 4.3.3 | Jetons de couleur dans `src/app/globals.css`, pas de couleurs brutes. |
| Supabase | `@supabase/ssr` 0.12, `supabase-js` 2.120 | Uniquement la clé publique (publishable). Aucune clé secrète dans le code ni dans l'historique git (vérifié). |
| Tests | **Aucun outil de test installé** | Seulement un script SQL manuel `supabase/tests/securite.sql`, jamais exécuté. |

`npm audit` : 0 vulnérabilité connue. `.env*` est ignoré par git ; seul `.env.example` (vide) est suivi.

### 2.2 Scripts npm

| Script | Rôle | Résultat |
|---|---|---|
| `dev` | Serveur de développement | — |
| `lint` | ESLint | OK |
| `types` | `next typegen` + `tsc --noEmit` | OK |
| `build` | Build de production | OK **si** les variables Supabase sont présentes (sinon la page tableau de bord échoue au build, comportement voulu par `src/lib/supabase/env.ts`). |
| `verifier` | lint + types + build | **Passe** sur `main` et sur PR 2 (testé avec des variables factices). |

### 2.3 Fonctionnalités en place (branche `main`)

| Fonction | Où | État |
|---|---|---|
| Inscription / connexion / déconnexion e‑mail + mot de passe | `src/app/(auth)/` | Fonctionne. Confirmation par e‑mail via `/auth/callback`. |
| Protection des pages privées | `src/proxy.ts` + `src/lib/supabase/proxy.ts` (redirection) **et** `exigerUtilisateur()` dans chaque page et Server Action (vérification serveur `getUser()`) | Bon : double contrôle, pas seulement l'interface. |
| Tableau « Ce mois‑ci » : attendu, encaissé, en retard, taux, liste triée par urgence, filtres par statut, mois précédent/suivant | `src/app/tableau-de-bord/page.tsx` | Fonctionne, chiffres calculés depuis la base. |
| Biens : liste, création, fiche, modification, suppression, mise en location (création du bail), fin de bail | `tableau-de-bord/biens/`, `_actions/biens.ts` | Fonctionne. |
| Propriétaires : liste, création, fiche, modification, suppression, lien de rapport (copier, régénérer) | `tableau-de-bord/proprietaires/`, `_actions/proprietaires.ts` | Fonctionne. |
| Locataires : liste, création, fiche, modification, suppression (refusée s'il a un historique) | `tableau-de-bord/locataires/` | Fonctionne. |
| Encaissement (paiement partiel possible, montant ≤ reste dû) | `_actions/encaissement.ts` | Fonctionne, avec les failles décrites en §5. |
| Relance WhatsApp en un clic (lien `wa.me` prérempli, aucun envoi automatique) | `src/lib/format.ts` (`lienWhatsApp`, `messageRelance`) | Fonctionne. |
| Rapport propriétaire public par lien secret, mois par mois, imprimable, non indexé | `src/app/rapport/[jeton]/`, fonction SQL `rapport_proprietaire` | Fonctionne. |
| Données d'exemple « Kaya Immo » (agence vide uniquement) | `_actions/exemple.ts` | Fonctionne, mais exemple ivoirien (Cocody, +225). |
| Site public : accueil, tarifs, mentions légales, confidentialité, conditions | `src/app/(site)/` | En ligne, textes LOYO au tutoiement, coordonnées `[À COMPLÉTER]`. |
| Limite de biens par plan (5 gratuit / 40 « Agence ») | `creerBien` | Vérifiée côté serveur (mais pas dans la base). |
| En‑têtes de sécurité HTTP (nosniff, DENY, Referrer‑Policy, Permissions‑Policy) | `next.config.ts` | En place. Pas encore de Content‑Security‑Policy. |

### 2.4 Base de données réelle (Supabase, lecture seule)

Migrations appliquées en production : `0001_init` et `0002_loyo` uniquement. Le fichier `0003_bail_actif_par_agence.sql` visible sur l'ancienne branche `…ak0s8x` n'appartient pas à `main` et n'a jamais été appliqué.

| Table | RLS | Politiques | Lignes actuelles |
|---|---|---|---|
| `profils` (1 compte = 1 agence) | oui | 4 | 2 |
| `proprietaires` | oui | 4 | 3 |
| `biens` | oui | 4 | 8 |
| `locataires` | oui | 4 | 7 |
| `baux` | oui | 4 | 7 |
| `echeances` | oui | 4 | 28 |
| `paiements_loyer` | oui | 4 | 18 |

Les données actuelles sont l'exemple Kaya Immo chargé sur un compte de test (2 comptes au total).

Points forts du schéma (à garder) :
- identifiants UUID, contraintes `NOT NULL` et `CHECK` partout ;
- montants en **entiers FCFA** (`integer`), jamais en nombres à virgule ;
- **clés étrangères composées** `(x_id, user_id)` : la base refuse physiquement de relier un bail au bien d'une autre agence ;
- index sur chaque clé étrangère ;
- un seul bail actif par bien (index unique partiel) ;
- une seule échéance par bail et par mois ;
- **statut d'échéance calculé** dans la vue `vue_echeances` (payée / partielle / en retard / à venir), jamais stocké ;
- vue en `security_invoker` (elle applique la RLS de la personne connectée) ;
- fonctions `SECURITY DEFINER` avec `search_path = ''` et droits `EXECUTE` restreints ;
- l'agence ne peut pas changer son propre plan (droit `UPDATE` limité à la colonne `nom_agence`).

### 2.5 État des PR 1 et 2

- **Aucune des deux ne touche à la base** (vérifié : pas de fichier dans `supabase/`).
- PR 1 : 5 commits (mobile, couleur bleu nuit, logo S sous un toit, retrait de la phrase « 30 à 200 logements », renommage Loyo → Sall Immobilier dans les textes).
- PR 2 : refonte visuelle du tableau de bord uniquement (13 fichiers) : nouvelle palette, polices Source Serif 4 + IBM Plex Sans, navigation latérale verte, vouvoiement sur le tableau de bord. Les autres pages gardent l'ancien style et le tutoiement.
- La couleur bleu nuit de PR 1 est remplacée par le vert de PR 2 : **PR 1 et PR 2 doivent être fusionnées ensemble**, jamais PR 1 seule si l'on veut la nouvelle identité.
- Les deux passent `npm run verifier`.

## 3. Ce qu'on garde

| À garder | Pourquoi |
|---|---|
| La pile Next.js 16 + TypeScript + Supabase + Tailwind 4 | Moderne, déjà configurée, conforme à la consigne « ne pas changer la stack ». |
| `proxy.ts` + `exigerUtilisateur()` | Bon modèle de protection serveur ; il faudra l'étendre à « membre de l'agence active + rôle ». |
| La validation serveur (`src/lib/validation.ts`) | Simple, en français, sans dépendance. Peut évoluer vers des schémas par module. |
| Les principes du schéma (§2.4) | Les règles d'or sont bonnes ; il faut changer la **clé d'appartenance** (`user_id` → `agence_id`), pas tout jeter. |
| La vue calculée des échéances | Exactement ce que demande le cahier des charges (statut non stocké). |
| La relance WhatsApp | Conforme : action explicite, pas d'envoi automatique. |
| Le principe du rapport par lien secret | À renforcer (jetons hachés, expiration). |
| Le design de PR 2 (après validation de Sall) | Base du design system SALL IMMOBILIER. |
| `formaterMontant()` (« 150 000 FCFA » avec espaces insécables) | Déjà conforme. |

## 4. À adapter pour le Sénégal

Bonne nouvelle : le Sénégal et la Côte d'Ivoire utilisent la **même monnaie** (franc CFA BCEAO, code XOF) et le **même fuseau horaire** (UTC+0, sans heure d'été). Les montants et le calcul des retards (`current_date` de la base, en UTC) restent justes à Dakar.

| Élément | Aujourd'hui | Pour le Sénégal | Où |
|---|---|---|---|
| Indicatif par défaut | `+225` ajouté aux numéros à 10 chiffres commençant par 0 | `+221`, numéros à 9 chiffres (77, 78, 76, 75, 70, 33…) | `src/lib/validation.ts` (`telephone`) |
| Affichage des numéros | Groupes de 2 chiffres | Format sénégalais `+221 77 123 45 67` | `src/lib/format.ts` (`formaterTelephone`) |
| Ville par défaut | `'Abidjan'` dans la base **et** dans le code | Dakar, liste suggérée (Dakar, Thiès, Saint‑Louis, Touba, Mbour, Kaolack, Ziguinchor, Matam, Louga, Tambacounda) mais saisie libre | Migration 0002 (valeur par défaut : nouvelle migration), `_actions/biens.ts` |
| Commune / quartier | Seulement « quartier » | Ajouter « commune », les deux en texte libre | Nouvelle migration |
| Pays | `site.pays = "Côte d'Ivoire"` | Sénégal | `src/config/site.ts` |
| Moyens de paiement | `especes`, `mobile_money`, `virement` | Espèces, Wave, Orange Money, virement, chèque, autre | Nouvelle migration + `src/lib/types.ts` |
| Types de bien | studio, appartement, villa, magasin, bureau | + maison, terrain, autre | Nouvelle migration |
| Format des dates | « 5 déc. » | `05/12/2026` (jour/mois/année) dans les tableaux | `src/lib/format.ts` |
| Fuseau | Calcul en UTC, commentaire « Abidjan » | `Africa/Dakar` explicite (même résultat, mais documenté et sûr) | `src/lib/format.ts` (`aujourdhui`) |
| Exemple Kaya Immo | Cocody, Riviera, noms et numéros ivoiriens | Exemple sénégalais fictif clairement signalé comme « exemple » | `_actions/exemple.ts` |
| Textes | Tutoiement, « Abidjan, Douala, Kinshasa » | Vouvoiement (choix validé), Sénégal | Toutes les pages, `README.md`, `docs/cahier-des-charges.md` |
| Message de relance | « votre loyer de [mois] ([montant]) pour [bien]… » | Modèle du cahier des charges (Bonjour [Prénom], … [Adresse] … [Agence]) | `src/lib/format.ts` |
| Mentions légales | `[À COMPLÉTER]` | Droit sénégalais : loi n° 2008‑12 sur les données personnelles, déclaration à la CDP (Commission de protection des données personnelles) à vérifier avec un juriste | `src/app/(site)/` |

## 5. Risques de sécurité

| # | Gravité | Constat | Preuve | Correction proposée |
|---|---|---|---|---|
| S1 | **Bloquant** | **Un compte = une agence** : toute la sécurité repose sur `user_id`. Impossible d'ajouter un employé sans lui donner le mot de passe du gérant. | Politiques RLS de 0002 : `auth.uid() = user_id` | Modèle multi‑agences (§6). |
| S2 | **Bloquant** | **Suppression d'historique financier** : supprimer un bien (sans bail en cours) efface en cascade ses anciens baux, échéances et **paiements**. | `0002_loyo.sql` : `on delete cascade` de `biens` → `baux` → `echeances` → `paiements_loyer` ; `supprimerBien()` | Archivage (`archive_le`) au lieu de suppression ; clés étrangères en `restrict`. |
| S3 | **Bloquant** | **Paiements modifiables et supprimables** : les politiques `update` et `delete` existent sur `paiements_loyer`. Via l'API Supabase (clé publique + session), une personne connectée peut modifier un montant ou supprimer un paiement de sa propre agence sans trace. | Boucle des politiques dans 0002 | Retirer `update`/`delete` ; correction par annulation / contre‑écriture avec motif et auteur. |
| S4 | Important | **Double encaissement possible** : le contrôle « montant ≤ reste dû » est fait dans l'application, puis l'insertion a lieu ensuite. Deux clics simultanés peuvent dépasser le dû. Rien dans la base ne l'empêche. | `_actions/encaissement.ts` | Fonction SQL transactionnelle avec verrou (`FOR UPDATE`) qui vérifie et insère en une seule opération. |
| S5 | Important | **Opérations non transactionnelles** : « nouveau locataire + bail » se fait en deux requêtes, avec un nettoyage manuel en cas d'échec. Idem pour le chargement de l'exemple. | `_actions/biens.ts` (`mettreEnLocation`) | Fonctions SQL transactionnelles. |
| S6 | Important | **Jetons de rapport stockés en clair**, sans date d'expiration ni révocation (seulement régénération). Lisibles par toute personne connectée de l'agence. | Colonne `proprietaires.jeton_rapport` | Table `jetons_rapports` : hachage SHA‑256, `expire_le`, `revoque_le`, auteur. |
| S7 | Important | Le rapport public permet de remonter **tous les mois** de l'historique (paramètre `mois` libre). | `rapport_proprietaire(p_jeton, p_mois)` | Limiter à la période autorisée par l'agence. |
| S8 | Important | **Écriture déclenchée par l'affichage** : ouvrir le tableau de bord d'un mois crée ses échéances. Cliquer sur « Mois suivant » crée des échéances futures (la base contient déjà des échéances de **janvier 2027**). Inversement, un mois jamais ouvert n'a aucune échéance : les retards de ce mois sont invisibles. | `page.tsx` appelle `generer_echeances` ; base : 7 échéances au 01/01/2027 | Génération à la création du bail + tâche planifiée mensuelle (`pg_cron`) ; plus aucune écriture lors d'un simple affichage. |
| S9 | Important | La limite de biens du plan n'est vérifiée que dans l'application (compte puis insertion). | `creerBien()` | Contrôle dans la base (trigger ou fonction). |
| S10 | Important | Un seul bail actif par bien est garanti seulement si `fin` est vide : un bail avec une date de fin future et un nouveau bail peuvent se chevaucher. | Index `baux_un_actif_par_bien` | Contrainte d'exclusion sur la période (`daterange`). |
| S11 | Important | **Dépôt GitHub public** et branche par défaut incorrecte (`claude/project-thread-ak0s8x`). Le code n'a pas de secret, mais un produit commercial ne doit pas être public. | API GitHub : `private: false` | Sall passe le dépôt en privé (ou crée `sall-immobilier` privé, voir §8). |
| S12 | Important | Protection contre les mots de passe divulgués désactivée dans Supabase Auth. | Conseiller de sécurité Supabase | L'activer (réglage, pas de code). |
| S13 | Important | **Test de sécurité jamais exécuté**, aucun test automatique. | `supabase/tests/securite.sql` | Environnement de test isolé (§7) + tests RLS automatisés. |
| S14 | Mineur | Le lien du rapport est construit à partir de l'en‑tête `Host` de la requête. | `src/lib/origine.ts` | Utiliser une adresse fixe `NEXT_PUBLIC_SITE_URL`. |
| S15 | Mineur | Pas de Content‑Security‑Policy. | `next.config.ts` | L'ajouter. |
| S16 | Mineur | La fonction publique `rapport_proprietaire` est signalée par Supabase (SECURITY DEFINER exécutable par anon). **C'est voulu** (rapport sans compte) ; elle filtre bien par jeton et refuse les jetons < 32 caractères. À ré‑auditer lors du passage aux jetons hachés. | Conseiller de sécurité Supabase | Garder, ré‑auditer. |

Ce qui est **déjà bien** : clé secrète jamais utilisée, RLS active sur toutes les tables, droits `anon` retirés, `search_path` vide sur les fonctions privilégiées, contrôle serveur de chaque action, validation serveur des champs.

## 6. Changements nécessaires pour le multi‑utilisateurs

C'est le plus gros chantier. Il touche la base, la sécurité et presque toutes les requêtes.

### 6.1 Nouveau modèle (proposition, à valider en phase 1)

| Table | Rôle |
|---|---|
| `agences` | L'espace de travail (nom commercial, logo, contacts, ville, plan). Remplace la partie « agence » de `profils`. |
| `profils` | Devient le profil de la **personne** (nom, téléphone), plus de l'agence. |
| `membres_agence` | Qui appartient à quelle agence, avec quel rôle (`owner`, `admin`, `manager`, `accountant`, `viewer`) et quel état (actif / désactivé). Unicité `(agence_id, user_id)`. |
| `invitations_agence` | Invitation par e‑mail : jeton haché, rôle proposé, expiration, révocation. |
| `journaux_activite` | Qui a fait quoi, quand (créations, paiements, annulations, changements de rôle). Alimenté par la base, non modifiable. |
| `jetons_rapports` | Liens de rapport hachés, avec expiration et révocation. |
| Tables métier existantes | `agence_id` remplace `user_id` comme clé d'appartenance ; `user_id` devient `cree_par` (traçabilité). Clés étrangères composées `(x_id, agence_id)`. Colonnes d'archivage. |
| `paiements_loyer` | + `enregistre_par`, `moyen` étendu, `reference`, annulation par contre‑écriture (`annule_le`, `annule_par`, `motif`). |

### 6.2 Sécurité dans la base

- Une fonction `a_le_droit(agence_id, permission)` (`SECURITY DEFINER`, `search_path` vide, `STABLE`) vérifie à chaque requête : identité, appartenance **active** à l'agence, rôle, permission.
- Toutes les politiques RLS l'utilisent : un membre désactivé perd ses droits **immédiatement**, sans attendre l'expiration de sa session.
- Changement de rôle uniquement via une fonction qui vérifie que l'auteur est OWNER (ou ADMIN autorisé) et qu'il ne peut pas se donner un rôle supérieur ; il doit toujours rester au moins un OWNER.
- L'« agence active » est choisie par l'utilisateur (cookie) mais **jamais crue telle quelle** : chaque action la revérifie côté serveur, et la RLS la revérifie dans la base.

### 6.3 Migration des données existantes

Les deux comptes actuels deviennent chacun une agence dont ils sont OWNER. Les migrations (0003, 0004…) ajouteront `agence_id`, le rempliront à partir de `user_id`, puis basculeront les clés et les politiques. **0001 et 0002 ne seront jamais modifiées.** Les migrations seront relues et testées sur un environnement isolé avant toute application en production.

### 6.4 Application

- `exigerUtilisateur()` devient `exigerMembre(permission)` : session + agence active + permission.
- Écrans à créer : sélection d'agence, membres, invitations, acceptation d'invitation, historique des changements de rôle, paramètres d'agence.
- **Envoi d'e‑mails** (invitations) : il faut un service d'e‑mail (Resend, prévu) ; le serveur d'e‑mails intégré de Supabase est très limité en nombre d'envois et ne convient pas à la production.

## 7. Difficultés techniques

| # | Difficulté | Explication | Piste |
|---|---|---|---|
| D1 | **Pas d'environnement de test isolé** | Le plan Supabase gratuit n'a pas de « branches ». Les tests de sécurité exigent de créer des agences A et B fictives, ce qui est interdit en production. Une tentative précédente d'insérer des utilisateurs de test via l'outil SQL a été bloquée (confirmation impossible). | Option 1 : un second projet Supabase gratuit réservé aux tests. Option 2 : PostgreSQL local dans l'environnement de développement avec un schéma `auth` simulé. Option 3 : Supabase Pro + branches. **Décision de Sall.** |
| D2 | Hébergement gratuit inadapté à un produit payant | **Supabase gratuit** : projet mis en pause après 1 semaine d'inactivité, **aucune sauvegarde automatique** (inacceptable pour des données financières). **Vercel Hobby** : les règles d'usage de Vercel réservent Hobby à un usage personnel non commercial. Le plan exact de l'équipe Vercel n'est pas lisible par l'API, à confirmer dans Vercel → Settings → Billing. | Avant la phase pilote : Supabase Pro (25 $/mois, sauvegardes quotidiennes 7 jours) et Vercel Pro (20 $/mois par développeur). Environ 45 $/mois (≈ 27 000 FCFA), hors nom de domaine et e‑mails. |
| D3 | Refonte de la sécurité sur une base déjà en service | Changer la clé d'appartenance de toutes les tables, sans perdre de données ni ouvrir de faille pendant la transition. | Migrations en plusieurs étapes, chacune testée sur l'environnement isolé. |
| D4 | Aucun outil de test | Ni tests unitaires, ni tests de parcours, ni tests RLS automatisés. | Ajouter Vitest (règles métier), des tests SQL de RLS, Playwright (parcours, 375 px / tablette / ordinateur). |
| D5 | Génération des échéances | Aujourd'hui dépend de l'affichage d'une page (S8). | `pg_cron` (disponible sur Supabase) pour générer chaque mois, + génération à la création du bail. |
| D6 | Deux PR en attente | PR 1 et PR 2 empilées, PR 2 attend la validation. Tout le reste du travail doit partir d'elles pour éviter des conflits. | Décider leur sort avant la phase 2. |
| D7 | Nom du dépôt | Le cahier des charges demande un dépôt privé `sall-immobilier`, sans supprimer LOYO. Vercel est relié à `Hawosa/loyo`. | Créer `sall-immobilier` privé au moment voulu et y relier un nouveau projet Vercel, ou garder `loyo` passé en privé. **Décision de Sall.** |
| D8 | Volume du travail | Le cahier des charges couvre 10 modules, les équipes, le site, les tests. | Phases courtes, une PR par étape, validation régulière. |

## 8. Décisions à prendre par Sall (avant la phase 1 ou pendant)

> Réponses de Sall le 15/12/2026 : tests sur un **second projet Supabase gratuit** ; on **garde le dépôt `loyo`** ; **oui**, un employé peut appartenir à plusieurs agences. La question 2 (offres payantes) reste ouverte.

1. **Environnement de test** (D1) : second projet Supabase gratuit (recommandé pour commencer, gratuit, isolé) ou autre option.
2. **Hébergement payant** (D2) : à quel moment passer en Supabase Pro et Vercel Pro (au plus tard avant la première agence pilote).
3. **Dépôt** (D7) : nouveau dépôt privé `sall-immobilier` ou dépôt `loyo` passé en privé.
4. **PR 1 et PR 2** : valider le design du tableau de bord, puis les fusionner ensemble.
5. **Un employé dans plusieurs agences ?** Le modèle le permet facilement ; à confirmer.
6. **Tarifs** : les prix LOYO restent des hypothèses ; il faut aussi décider comment compter les utilisateurs supplémentaires.

## 9. Proposition de plan d'exécution

| Phase | Contenu | Livrable | Validation de Sall |
|---|---|---|---|
| 0 | Cet audit | `docs/audit-loyo.md` | Lecture |
| 1 · Conception | Cahier des charges, architecture, modèle de données, matrice des permissions, stratégie de sécurité, plan de tests | 6 documents dans `docs/` | **Oui** (décisions structurantes) |
| 2 · Design system | Finaliser PR 2 : couleurs, polices, composants, tableaux, formulaires, logo, favicon | PR 1 + PR 2 fusionnées | **Oui** (visuel) |
| 3 · Base de données | Environnement de test, migrations 0003+ (agences, membres, `agence_id`, archivage, paiements traçables, jetons hachés, journal), types régénérés, tests RLS A/B | Migrations relues + rapport de tests | **Oui** avant application en production |
| 4 · Auth et équipes | Création d'agence, invitations (Resend), rôles, agence active, révocation | Parcours testés | Démonstration |
| 5 · Modules métier | Tableau de bord, biens, propriétaires, locataires, baux, échéances, paiements, relances, rapports, paramètres, équipes (dans cet ordre) | Une PR par module, avec tests | Au fil de l'eau |
| 6 · Site public | Accueil, fonctionnalités, tarifs, à propos, contact, légal | Pages publiques | **Oui** |
| 7 · Tests et audit | Unitaires, intégration, RLS, parcours, responsive, sécurité, performance | Tableau de résultats | Lecture |
| 8 · Mise en ligne | Dépôt privé, plans payants, variables, domaine | Application en ligne | **Oui** (irréversible) |
| 9 · Bilan | Les 10 points du bilan final | Rapport | Lecture |

**Corrections urgentes proposées en premier (dans la phase 3, sans attendre la fin de la refonte)** : S2 (cascade qui efface les paiements), S3 (paiements modifiables), S8 (échéances créées par l'affichage), S11 (dépôt public, action de Sall), S12 (mots de passe divulgués, réglage).

## 10. Annexe : vérifications effectuées

- Lecture complète de `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/`, `package.json`, `next.config.ts`, des 2 migrations, du test SQL, de toutes les Server Actions, du proxy, des clients Supabase, de la validation et du formatage.
- `npm ci` puis `npm run verifier` : OK sur `main` et PR 2 (variables Supabase factices).
- `npm audit --omit=dev` : 0 vulnérabilité. `npm outdated` : mises à jour mineures disponibles (Next 16.5.2, Tailwind 4.3.5).
- Recherche de secrets dans tout l'historique git : aucun.
- Supabase (lecture seule) : liste des migrations, RLS et politiques par table, conseillers sécurité et performance (seuls avertissements : fonction de rapport publique, protection des mots de passe divulgués ; index jamais utilisés, normal vu le faible volume), nombre de lignes, plan de l'organisation (**gratuit**).
- GitHub : dépôt **public**, branche par défaut `claude/project-thread-ak0s8x`, PR 1 et PR 2 ouvertes.
- Vercel : équipe et projet lus ; plan non exposé par l'API.

# SALL IMMOBILIER · Modèle de données

Statut : **proposition à valider** (phase 1). Rien n'est encore créé dans la base.

## 1. Règles communes à toutes les tables métier

| Règle | Mise en œuvre |
|---|---|
| Identifiants | `id uuid primary key default gen_random_uuid()` |
| Appartenance | `agence_id uuid not null references agences` sur **chaque** table métier |
| Isolation physique | `unique (id, agence_id)` + clés étrangères **composées** `(x_id, agence_id)` : impossible de relier deux agences |
| Traçabilité | `cree_le`, `cree_par` (utilisateur), `modifie_le`, `modifie_par` |
| Archivage | `archive_le timestamptz` (+ `archive_par`) au lieu de supprimer |
| Montants | `integer` en FCFA, `check (montant >= 0)` ; jamais de `numeric`/`float` |
| Dates métier | `date` (jour à Dakar) ; horodatages `timestamptz` |
| Suppressions | Clés étrangères en `on delete restrict` : la base refuse d'effacer ce qui a un historique |
| RLS | Activée partout ; politiques basées sur `a_la_permission(agence_id, '…')` |

`user_id` disparaît comme clé d'isolation. Il est remplacé par `agence_id` (isolation) et `cree_par` (traçabilité).

## 2. Schéma des relations

```
auth.users ─1──1─ profils
     │
     └─n── membres_agence ──n─1── agences ──1─n── invitations_agence
                                     │
        ┌──────────────┬─────────────┼──────────────┬──────────────┐
   proprietaires     biens       locataires     journaux_activite  plans (référence)
        │  1─n         │                │
        └──────────► biens ◄── baux ──► locataires
                                 │ 1─n
                              echeances
                                 │ 1─n
                           paiements_loyer  (contre‑écritures liées)
   proprietaires 1─n jetons_rapports
```

## 3. Tables

### 3.1 Comptes et équipes

**`agences`**
| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| nom_commercial | text | 2–120 caractères |
| telephone, email, adresse, ville | text | facultatifs, formats vérifiés ; ville par défaut « Dakar » |
| logo_chemin | text | facultatif (Supabase Storage, dossier de l'agence) |
| plan_id | text | FK `plans`, défaut `decouverte` ; **non modifiable par les membres** |
| preferences | jsonb | notifications, etc. |
| cree_le, archive_le | timestamptz | |

**`profils`** (existe déjà ; change de sens) : profil de la **personne** : `user_id` PK, `nom_complet`, `telephone`, `agence_active_id` (préférence seulement). La colonne `nom_agence` est conservée en lecture pour la migration puis n'est plus utilisée.

**`membres_agence`**
| Colonne | Type | Contraintes |
|---|---|---|
| id | uuid | PK |
| agence_id | uuid | FK |
| user_id | uuid | FK `auth.users` |
| role | text | `owner`, `admin`, `manager`, `accountant`, `viewer` |
| actif | boolean | défaut `true` ; `false` = accès coupé immédiatement |
| desactive_le, desactive_par | | |
| unique | | `(agence_id, user_id)` |
| règle | | au moins un `owner` actif par agence (vérifié par la fonction de changement de rôle) |

**`invitations_agence`**
| Colonne | Type | Contraintes |
|---|---|---|
| id, agence_id | uuid | |
| email | text | normalisé en minuscules |
| role | text | jamais `owner` (le transfert de propriété est une opération à part) |
| jeton_hache | text | SHA‑256 du jeton envoyé par e‑mail ; le jeton en clair n'est jamais stocké |
| expire_le | timestamptz | 7 jours |
| acceptee_le, revoquee_le, invitee_par | | |
| unique | | une invitation ouverte par e‑mail et par agence |

**`historique_roles`** : chaque changement de rôle ou d'état d'un membre (avant, après, auteur, date). Écrit uniquement par les fonctions SQL ; en lecture seule pour l'application.

**`plans`** (table de référence, lecture seule) : `id`, `nom`, `prix_mensuel`, `limite_biens`, `limite_utilisateurs`, `actif`. Les tarifs ne sont plus codés en dur.

### 3.2 Métier

**`proprietaires`** : `nom_complet`, `telephone` (+221 par défaut), `email`, `pays_residence`, `adresse`, `notes`, `archive_le`. Le jeton de rapport **quitte** cette table (voir `jetons_rapports`).

**`biens`**
| Colonne | Type | Contraintes |
|---|---|---|
| reference | text | unique par agence ; générée (`B-0001`) si vide |
| nom | text | 2–120 |
| type | text | studio, appartement, villa, maison, magasin, bureau, terrain, autre |
| adresse | text | facultatif |
| ville | text | défaut « Dakar », texte libre |
| commune, quartier | text | texte libre |
| description | text | ≤ 2 000 |
| nb_pieces | smallint | facultatif, 0–50 |
| surface_m2 | integer | facultatif |
| proprietaire_id | uuid | FK composée |
| etat | text | `disponible`, `maintenance`, `indisponible` (saisi) |
| loyer_prevu | integer | facultatif |

Le statut « **loué** » n'est pas saisi : il est **calculé** (un bail en cours existe). On évite ainsi un bien « loué » sans bail ou « disponible » avec un locataire.

**`locataires`** : `nom_complet`, `telephone` (obligatoire, normalisé), `email`, `adresse`, `date_entree`, `notes`, `archive_le`.

**`baux`**
| Colonne | Type | Contraintes |
|---|---|---|
| bien_id, locataire_id | uuid | FK composées |
| loyer_mensuel | integer | > 0 |
| debut, fin | date | `fin` facultative, `fin >= debut` |
| jour_echeance | smallint | 1–28 |
| caution | integer | ≥ 0, défaut 0 |
| caution_restituee | integer | ≥ 0, ≤ caution |
| notes | text | |
| termine_le, termine_par, motif_fin | | |
| contrainte | | **exclusion** : pas deux baux du même bien sur des périodes qui se chevauchent (`exclude using gist (bien_id with =, daterange(debut, fin, '[]') with &&)`) |

Le **statut** du bail (à venir, en cours, terminé) est calculé à partir des dates. Le **loyer d'un bail en cours ne se modifie pas** : on termine le bail et on en crée un nouveau (l'historique est préservé). Les erreurs de saisie sur un bail sans paiement restent corrigeables.

**L'avance** : à la création du bail, « N mois d'avance » génère les N premières échéances et enregistre un paiement de type `avance` sur chacune. Elle apparaît donc normalement dans l'historique.

**`echeances`** (inchangée sur le fond) : `bail_id`, `mois` (1er du mois), `montant_du`, `date_limite`, unique `(bail_id, mois)`. Créées par la fonction planifiée et à la création du bail ; **jamais** à l'affichage. Le montant dû est figé au moment de la création (copie du loyer).

**`paiements_loyer`**
| Colonne | Type | Contraintes |
|---|---|---|
| echeance_id | uuid | FK composée, `on delete restrict` |
| montant | integer | **≠ 0** ; négatif uniquement pour une contre‑écriture |
| paye_le | date | ≤ aujourd'hui |
| moyen | text | especes, wave, orange_money, virement, cheque, autre, avance |
| reference | text | facultatif (n° de transaction Wave, n° de chèque…) |
| note | text | |
| enregistre_par | uuid | auteur, rempli par la base |
| annule_paiement_id | uuid | si renseigné : cette ligne annule le paiement visé (montant opposé) |
| motif | text | obligatoire pour une annulation |
| règles | | pas de `UPDATE` ni de `DELETE` possibles ; un paiement ne peut être annulé qu'une fois ; somme validée ≤ montant dû |

Ligne existante `mobile_money` : conservée telle quelle (valeur historique acceptée) mais plus proposée.

### 3.3 Rapports et journal

**`jetons_rapports`** : `proprietaire_id` (FK composée), `jeton_hache` (SHA‑256), `cree_par`, `cree_le`, `expire_le` (défaut 6 mois), `revoque_le`, `mois_min` (premier mois visible), `derniere_consultation`. Plusieurs jetons possibles, un seul actif à la fois par propriétaire.

**`journaux_activite`** : `agence_id`, `acteur_id`, `action` (ex. `paiement.cree`, `paiement.annule`, `membre.role_modifie`), `objet_type`, `objet_id`, `details jsonb` (sans donnée sensible inutile), `cree_le`. Écrit par des triggers et des fonctions ; **lecture seule** pour les membres autorisés, aucune modification ni suppression.

## 4. Vues calculées

| Vue | Contenu |
|---|---|
| `vue_echeances` | Comme aujourd'hui + `agence_id`, propriétaire, adresse ; ne compte que les paiements (y compris contre‑écritures) ; statut calculé à la date de Dakar |
| `vue_biens` | Bien + statut calculé (`loue` si bail en cours, sinon l'état saisi) + bail en cours |
| `vue_tableau_de_bord` | Agrégats par agence et par mois (attendu, encaissé, reste, retards, taux) |

Toutes en `security_invoker` : elles appliquent la RLS de l'utilisateur.

## 5. Fonctions SQL (opérations sensibles, transactionnelles)

| Fonction | Rôle | Type |
|---|---|---|
| `a_la_permission(agence, permission)` | Vrai si l'utilisateur est membre **actif** avec un rôle autorisé | `SECURITY DEFINER`, `STABLE` |
| `creer_agence(nom)` | Crée l'agence + l'appelant devient OWNER | `SECURITY DEFINER` |
| `inviter_membre`, `revoquer_invitation`, `accepter_invitation(jeton)` | Invitations | `SECURITY DEFINER` |
| `changer_role`, `desactiver_membre`, `reactiver_membre` | Équipe (garde au moins un OWNER, interdit l'auto‑promotion) | `SECURITY DEFINER` |
| `creer_bail(...)` | Locataire éventuel + bail + premières échéances + avance, en une transaction | `SECURITY INVOKER` |
| `terminer_bail(...)` | Fin de bail, motif | `SECURITY INVOKER` |
| `enregistrer_paiement(...)` | Verrou sur l'échéance, contrôle du reste dû, insertion, journal | `SECURITY INVOKER` |
| `annuler_paiement(id, motif)` | Contre‑écriture | `SECURITY INVOKER` |
| `generer_echeances_du_mois()` | Pour toutes les agences, appelée par pg_cron | réservée au rôle `postgres` |
| `creer_lien_rapport`, `revoquer_lien_rapport` | Renvoie le jeton en clair **une seule fois** | `SECURITY INVOKER` |
| `rapport_proprietaire(jeton, mois)` | Rapport public, compare le hachage, vérifie expiration / révocation / mois autorisé | `SECURITY DEFINER`, exécutable par `anon` |

Toutes : `set search_path = ''`, noms qualifiés (`public.…`), paramètres vérifiés, `EXECUTE` retiré à `public` puis accordé au strict nécessaire.

## 6. Plan des migrations

> **Mise à jour du 15/12/2026** : le numéro `0003` a été pris par `0003_photos_biens` (photos des biens, espace de stockage privé). Les migrations ci‑dessous gardent leur ordre et seront numérotées à partir de `0004` au moment de leur écriture. La table `photos_biens` suit les mêmes règles que les tables métier : elle recevra `agence_id` dans la migration « agence_id métier », et les règles du stockage passeront de « le bien m'appartient » à « j'ai la permission sur l'agence du bien ». Les fichiers sont rangés par bien (`<bien_id>/<photo>.jpg`), donc **aucun fichier ne sera déplacé**.

| Migration | Contenu | Risque |
|---|---|---|
| `0003_agences_et_membres` | `plans`, `agences`, `membres_agence`, `invitations_agence`, `historique_roles`, `a_la_permission` ; une agence par profil existant, son utilisateur devient OWNER ; nouveau trigger d'inscription | Faible (ajouts) |
| `0004_agence_id_metier` | Ajout de `agence_id` sur les 6 tables (+ `photos_biens`), remplissage depuis `user_id`, nouvelles contraintes composées, nouvelles colonnes (commune, référence, caution…), extension des types et moyens, nouvelles politiques RLS, suppression des anciennes, `on delete restrict` | **Élevé** : testée deux fois sur le projet de test avec une copie des données |
| `0005_paiements_tracables` | Contre‑écritures, retrait de `UPDATE`/`DELETE`, fonctions d'encaissement et d'annulation | Moyen |
| `0006_jetons_rapports` | Table des jetons hachés, migration des jetons existants (hachés), nouvelle fonction de rapport | Moyen (les anciens liens continuent de fonctionner jusqu'à expiration) |
| `0007_journal` | Journal d'activité + triggers | Faible |
| `0008_echeances_automatiques` | pg_cron, contrainte d'exclusion des baux, nettoyage des échéances futures créées par erreur **sans paiement** (après accord) | Moyen |

Aucune migration ne supprime de paiement. Le nettoyage de la 0008 ne touche que des échéances futures sans aucun paiement, et sera montré à Sall avant d'être appliqué.

# SALL IMMOBILIER · Plan de tests

Statut : **proposition à valider** (phase 1).

## 1. Où tourner les tests

| Type | Outil | Environnement |
|---|---|---|
| Tests unitaires (formatage, téléphone, calculs, permissions côté application) | Vitest | Local, sans base |
| Tests de base de données (RLS, permissions, contraintes, fonctions) | Scripts SQL dans `supabase/tests/`, exécutés en transaction puis annulés | **Second projet Supabase gratuit** (décision du 15/12), jamais la production |
| Tests de parcours (inscription, invitation, encaissement…) | Playwright | Application locale branchée sur le projet de test |
| Tests d'affichage | Playwright, captures à 375 px, 768 px, 1 280 px | Idem |
| Contrôle continu | `npm run verifier` (lint, types, tests unitaires, build) | Avant chaque livraison |

Les agences A et B, leurs employés et leurs données sont **fictifs** et créés uniquement dans le projet de test. Chaque série de tests repart d'un état propre.

## 2. Tests de sécurité obligatoires (cahier des charges, partie 8)

| # | Scénario | Résultat attendu |
|---|---|---|
| T01 | A consulte ses biens | Ses biens, uniquement |
| T02 | B consulte ses biens | Ses biens, uniquement |
| T03 | A tente de lire les biens de B (tables, vues, filtres par id) | 0 ligne |
| T04 | A tente de modifier les données de B | 0 ligne modifiée |
| T05 | A tente de supprimer les données de B | 0 ligne supprimée |
| T06 | A tente de créer un bail sur un bien de B | Refusé par la base (clé composée) |
| T07 | Un employé de A est désactivé puis tente de lire / écrire | Refusé immédiatement, même avec sa session encore ouverte |
| T08 | Un VIEWER tente d'enregistrer un paiement (interface **et** appel direct à la base) | Refusé |
| T09 | Un MANAGER tente de se donner le rôle OWNER (ou ADMIN), y compris par requête fabriquée | Refusé, rôle inchangé |
| T10 | Rapport du propriétaire P de A | Seulement ses biens dans A ; aucune donnée d'autres propriétaires ou de B |
| T11 | Jeton invalide, trop court, expiré ou révoqué | Même réponse « lien invalide », aucune information |

## 3. Tests complémentaires

### Équipes et rôles
| # | Scénario | Attendu |
|---|---|---|
| T12 | Un ADMIN tente de modifier le rôle d'un autre ADMIN ou d'un OWNER | Refusé |
| T13 | Le dernier OWNER tente de se retirer ou de changer de rôle | Refusé |
| T14 | Accepter une invitation expirée / révoquée / déjà utilisée | Refusé |
| T15 | Accepter une invitation avec un compte dont l'e‑mail ne correspond pas | Refusé |
| T16 | Employé membre de A et B : bascule d'agence active | Ne voit que l'agence active ; un cookie falsifié vers une agence dont il n'est pas membre ne donne rien |
| T17 | Chaque changement de rôle apparaît dans l'historique | 1 ligne par changement |

### Argent et historique
| # | Scénario | Attendu |
|---|---|---|
| T18 | Paiement partiel puis solde | Statuts partiel → payé, reste 0 |
| T19 | Deux paiements simultanés dont la somme dépasse le dû | Un seul accepté |
| T20 | Tentative de `UPDATE` / `DELETE` sur un paiement (tout rôle, y compris OWNER) | Refusé |
| T21 | Annulation d'un paiement | Contre‑écriture avec motif et auteur ; solde recalculé ; double annulation refusée |
| T22 | Tentative de supprimer un bien / locataire / propriétaire ayant un historique | Refusé ; archivage possible |
| T23 | Deux baux qui se chevauchent sur le même bien | Refusé |
| T24 | Génération mensuelle relancée deux fois | Aucun doublon |
| T25 | Affichage d'un mois futur dans le tableau de bord | Aucune écriture en base |
| T26 | Bail avec 2 mois d'avance | 2 échéances payées de type « avance » |
| T27 | Statuts à la frontière : date limite = aujourd'hui (Dakar), hier, demain | À venir / en retard / à venir |
| T28 | Limite de biens du plan atteinte (y compris en parallèle) | Refusé avec message clair |

### Fonctions publiques et anonymes
| # | Scénario | Attendu |
|---|---|---|
| T29 | `anon` lit une table quelconque | Refusé |
| T30 | `anon` appelle une fonction autre que le rapport | Refusé |
| T31 | Rapport : mois antérieur à `mois_min` | Rien |

### Unitaires (Vitest)
- `formaterMontant` : 0, 150000, 1 000 000 → espaces insécables, « FCFA ».
- Téléphone : `77 123 45 67`, `+221771234567`, `00221 77…`, `33 8xx xx xx`, numéros étrangers, numéros invalides.
- Dates : jj/mm/aaaa, mois précédent/suivant, fin d'année.
- Message de relance WhatsApp et encodage de l'URL.
- Matrice des permissions de l'application = celle de la base (comparaison automatique).

### Parcours (Playwright)
1. Inscription → création d'agence → premier bien → propriétaire → locataire → bail → encaissement partiel → relance → rapport.
2. OWNER invite un MANAGER → acceptation → le MANAGER encaisse → l'OWNER le désactive → le MANAGER est bloqué.
3. Employé de deux agences : bascule.
4. Chaque page à 375 px, 768 px, 1 280 px : pas de débordement, textes lisibles, cibles tactiles ≥ 44 px.

## 4. Présentation des résultats

Chaque campagne produit un tableau : n°, scénario, attendu, obtenu, **CONFORME / ÉCHEC**, date, version (commit). Les échecs ne sont jamais masqués ; ils sont corrigés puis le test est relancé.

## 5. Critère de passage en production d'une migration

1. Appliquée au projet de test.
2. T01 à T31 (concernés) conformes.
3. Relue et validée par Sall.
4. Appliquée en production, puis vérification en lecture seule (conseillers de sécurité Supabase, nombre de lignes avant / après).

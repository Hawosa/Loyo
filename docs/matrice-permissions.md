# SALL IMMOBILIER · Matrice des permissions

Statut : **proposition à valider** (phase 1).

## 1. Principe

- Une **permission** = un droit précis (ex. `paiements.creer`).
- Un **rôle** = un ensemble fixe de permissions. En version 1, les rôles ne sont pas personnalisables (plus simple et plus sûr). Des permissions « à la carte » par employé pourront venir plus tard sans changer le modèle.
- La même matrice existe **dans la base** (fonction `a_la_permission`, qui fait foi) et **dans l'application** (`src/lib/permissions.ts`, pour afficher ou masquer les boutons). Un test vérifie que les deux sont identiques.
- Masquer un bouton n'est **jamais** une protection : la base refuse de toute façon.

Légende : ✅ autorisé · ❌ refusé · 👁 lecture seule

## 2. Matrice

| Permission | OWNER | ADMIN | MANAGER | ACCOUNTANT | VIEWER |
|---|---|---|---|---|---|
| **Tableau de bord** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Biens** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| Biens : créer / modifier | ✅ | ✅ | ✅ | ❌ | ❌ |
| Biens : archiver / désarchiver | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Propriétaires** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| Propriétaires : créer / modifier | ✅ | ✅ | ✅ | ❌ | ❌ |
| Propriétaires : archiver | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Locataires** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| Locataires : créer / modifier | ✅ | ✅ | ✅ | ❌ | ❌ |
| Locataires : archiver | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Baux** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| Baux : créer / terminer | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Échéances** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Paiements** : voir | ✅ | ✅ | ✅ | ✅ | ✅ |
| Paiements : enregistrer | ✅ | ✅ | ✅ | ✅ | ❌ |
| Paiements : annuler (contre‑écriture) | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Relances WhatsApp** : ouvrir | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Rapports propriétaires** : voir dans l'application | ✅ | ✅ | ✅ | ✅ | ✅ |
| Rapports : créer / partager / révoquer un lien | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Journal d'activité** : voir | ✅ | ✅ | 👁 ses propres actions | ✅ | ❌ |
| **Équipe** : voir la liste des membres | ✅ | ✅ | ✅ | ✅ | ✅ |
| Équipe : inviter / révoquer une invitation | ✅ | ✅ (rôles ≤ MANAGER) | ❌ | ❌ | ❌ |
| Équipe : changer un rôle | ✅ | ✅ (rôles ≤ MANAGER, jamais un ADMIN ni un OWNER) | ❌ | ❌ | ❌ |
| Équipe : désactiver / réactiver un membre | ✅ | ✅ (rôles ≤ MANAGER) | ❌ | ❌ | ❌ |
| Équipe : historique des changements de rôle | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Paramètres de l'agence** : voir | ✅ | ✅ | 👁 | 👁 | 👁 |
| Paramètres : modifier (nom, logo, contacts) | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Abonnement** : voir / gérer | ✅ | ❌ | ❌ | ❌ | ❌ |
| Transférer la propriété de l'agence | ✅ | ❌ | ❌ | ❌ | ❌ |

## 3. Règles qui ne dépendent pas du tableau

1. **Personne ne peut modifier son propre rôle**, ni se désactiver s'il est le dernier OWNER.
2. **Une agence a toujours au moins un OWNER actif.**
3. Le rôle OWNER ne se donne **jamais** par invitation ni par changement de rôle : uniquement par un **transfert de propriété** fait par un OWNER, avec confirmation.
4. Un ADMIN ne peut agir que sur des membres de rang inférieur (MANAGER, ACCOUNTANT, VIEWER).
5. Un membre **désactivé** n'a plus aucun droit, immédiatement (la base le vérifie à chaque requête). Ses actions passées restent dans l'historique, signées de son nom.
6. Le **plan** de l'agence n'est modifiable par aucun rôle depuis l'application : seulement par le futur processus de paiement (côté serveur).
7. Un employé membre de plusieurs agences a un rôle **distinct** dans chacune.
8. Aucune donnée financière ne peut être supprimée, quel que soit le rôle (y compris OWNER).

## 4. Points à valider par Sall

| Question | Proposition |
|---|---|
| Le MANAGER peut‑il enregistrer des paiements ? | Oui (le cahier des charges dit « selon ses permissions ») |
| Le MANAGER peut‑il annuler un paiement ? | Non : seuls OWNER, ADMIN et ACCOUNTANT (séparation des tâches) |
| Le VIEWER voit‑il les montants ? | Oui, en lecture seule |
| Le VIEWER peut‑il ouvrir une relance WhatsApp ? | Non (c'est une action envers un client) |

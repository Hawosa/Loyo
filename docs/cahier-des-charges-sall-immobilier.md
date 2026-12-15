# SALL IMMOBILIER · Cahier des charges (version 1)

Statut : **proposition à valider** (phase 1). Remplace `docs/cahier-des-charges.md` (LOYO), qui est conservé pour l'historique.

## 1. Le produit en une phrase

« Toute votre gestion immobilière, vos loyers et vos équipes au même endroit. »

SALL IMMOBILIER est un logiciel en ligne (SaaS) de **gestion locative** pour les agences immobilières, les gestionnaires indépendants et les propriétaires qui administrent plusieurs biens au **Sénégal**.

## 2. Le problème du client

Les agences gèrent encore leurs loyers avec des cahiers, Excel, WhatsApp et des appels. Conséquences : erreurs de calcul, retards non vus, propriétaires mal informés, employés qui travaillent chacun dans leur coin, aucun historique fiable.

## 3. Pour qui

| Profil | Exemple | Besoin principal |
|---|---|---|
| Agence immobilière | 3 à 10 employés, 30 à 300 biens, Dakar | Suivre les loyers de toute l'équipe, rendre des comptes aux propriétaires |
| Gestionnaire indépendant | 1 personne, 10 à 50 biens | Ne plus rien oublier, relancer vite |
| Propriétaire multi‑biens | Particulier, souvent de la diaspora | Voir clairement ce qui est payé |

## 4. Décisions déjà prises

| Décision | Choix | Date |
|---|---|---|
| Nom | SALL IMMOBILIER | 15/12/2026 |
| Marché | Sénégal (toutes régions), Dakar par défaut | 15/12/2026 |
| Langue / ton | Français, vouvoiement | 15/12/2026 |
| Devise | XOF, affiché « 150 000 FCFA », montants entiers | Cahier des charges |
| Fuseau | Africa/Dakar (UTC+0) | Cahier des charges |
| Identité visuelle | Vert profond #173F3A, or champagne #C5A46D (accent), blanc cassé #F6F5F1, noir doux #242B29 ; Source Serif 4 + IBM Plex Sans | 15/12/2026 (à confirmer sur la PR 2) |
| Pile technique | Next.js 16, TypeScript, Supabase (PostgreSQL), Tailwind CSS 4 | Conservée |
| Dépôt | On garde `Hawosa/loyo` (à passer en privé) | 15/12/2026 |
| Tests | Second projet Supabase gratuit, réservé aux tests | 15/12/2026 |
| Multi‑agences | Un employé **peut** appartenir à plusieurs agences | 15/12/2026 |

## 5. Périmètre de la version 1

| Module | Contenu | Priorité |
|---|---|---|
| A · Tableau de bord | Biens (total, loués, disponibles), loyers attendus / encaissés / restants / en retard, taux d'encaissement, dernières opérations, activité de l'équipe, échéances à venir, filtres mois / année / période | Indispensable |
| B · Biens | Référence, nom, type (studio, appartement, villa, maison, magasin, bureau, terrain, autre), adresse, ville, commune, quartier, description, pièces, surface, propriétaire, statut (disponible, loué, en maintenance, indisponible), loyer prévu ; fiche, historique, archivage | Indispensable |
| C · Propriétaires | Nom, téléphone, e‑mail, pays de résidence, adresse, notes ; biens, revenus, historique, rapport, archivage | Indispensable |
| D · Locataires | Nom, téléphone, e‑mail, adresse, date d'entrée, notes ; bien, bail, échéances, paiements, historique | Indispensable |
| E · Baux | Bien, locataire, loyer, début, fin, jour d'échéance, caution, avance, notes, statut ; un seul bail actif par bien ; fin de bail | Indispensable |
| F · Échéances | Liste du mois, statut calculé (payé, partiel, en retard, à venir), filtres, recherche, tri par urgence, historique | Indispensable |
| G · Paiements | Espèces, Wave, Orange Money, virement, chèque, autre ; partiels ; référence ; auteur ; **annulation par contre‑écriture** avec motif, jamais de suppression | Indispensable |
| H · Relances WhatsApp | Lien `wa.me` prérempli, ouvert par un clic ; jamais d'envoi automatique ; numéros normalisés | Indispensable |
| I · Rapports propriétaires | Lien privé, haché, expirable, révocable ; partage WhatsApp, copie, impression, mobile | Indispensable |
| J · Paramètres | Nom commercial, logo, téléphone, e‑mail, adresse, ville, préférences ; membres, rôles | Indispensable |
| Équipes | Invitations, rôles (OWNER, ADMIN, MANAGER, ACCOUNTANT, VIEWER), désactivation, historique des rôles, changement d'agence active | Indispensable |
| Site public | Accueil, fonctionnalités, tarifs, à propos, contact, connexion, inscription, mentions légales, confidentialité | Phase 6 |

**Important — Wave et Orange Money** sont des moyens de paiement **notés à la main**. L'application n'encaisse aucun argent.

## 6. Hors version 1 (non développé, non simulé)

Paiement des loyers en ligne, paiement des abonnements, comptabilité générale ou fiscale, annonces, marketplace, ventes, application mobile native, signature électronique, intégrations bancaires. L'architecture doit permettre de les ajouter plus tard.

## 7. Règles métier clés

1. **Caution, avance et loyer sont trois choses différentes.** La caution est conservée (dette envers le locataire), l'avance paie des mois à l'avance, le loyer est dû chaque mois.
2. **Le statut d'une échéance est toujours calculé** à partir des paiements validés et de la date du jour (à Dakar), jamais enregistré.
3. **Un bien n'a jamais deux baux en cours sur la même période.**
4. **L'historique financier ne se supprime jamais** : on archive les biens, propriétaires et locataires ; on annule un paiement par contre‑écriture.
5. **Les échéances sont générées automatiquement** chaque mois pour les baux en cours, pas lors de l'affichage d'une page.
6. **Un paiement ne peut pas dépasser le reste dû** (contrôle dans la base, à l'abri des doubles clics).
7. **Chaque opération sensible est journalisée** : qui, quoi, quand, dans quelle agence.

## 8. Tarification (hypothèses, non validées)

| Formule | Prix | Biens | Utilisateurs |
|---|---|---|---|
| Découverte | Gratuit | 5 | 1 (à confirmer) |
| Agence | 15 000 FCFA / mois | 40 | à définir |
| Développement | à définir | à définir | à définir |

Les limites seront stockées en configuration (table `plans`), pas dans le code. Le paiement des abonnements ne sera développé qu'après validation du modèle commercial.

## 9. Critères de réussite de la phase pilote

Voir la partie 13 du cahier des charges de Sall : création d'agence, plusieurs employés aux permissions contrôlées, isolation prouvée par les tests, paiements partiels, historiques conservés, relances, rapports protégés, vraies données au tableau de bord, mobile + ordinateur, `npm run verifier` vert, documentation à jour.

## 10. Questions encore ouvertes

| Question | Proposition par défaut |
|---|---|
| Quand passer en Supabase Pro et Vercel Pro ? | Au plus tard avant la première agence pilote (données réelles = sauvegardes obligatoires). |
| Combien d'utilisateurs par formule ? | Découverte 1, Agence 5, au‑delà sur devis. |
| Le gestionnaire indépendant est‑il une « agence » d'une personne ? | Oui : même modèle, pas de cas particulier. |
| L'avance consomme‑t‑elle automatiquement les échéances ? | Oui : enregistrée comme un crédit, imputée sur les échéances suivantes (à valider). |

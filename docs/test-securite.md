# Test de sécurité de la base (12 décembre 2026)

Joué par le connecteur Supabase sur le projet `loyo`, dans un bloc `DO` qui se termine par
`raise exception` : rien n'est resté en base.

| # | Vérification | Résultat attendu | Résultat |
|---|---|---|---|
| 1 | A crée propriétaire, bien, locataire, bail ; échéances du mois générées | 1 | 1 |
| 2 | A relance `generer_echeances` (doublons) | 0 | 0 |
| 3 | A voit ses échéances dans `vue_echeances` | 1 | 1 |
| 4 | B voit des lignes de A (6 tables + vue) | 0 | 0 |
| 5 | B modifie le propriétaire de A | 0 ligne | 0 |
| 6 | B modifie le bail de A | 0 ligne | 0 |
| 7 | B supprime le paiement de A | 0 ligne | 0 |
| 8 | B supprime le bien de A | 0 ligne | 0 |
| 9 | B crée un bail sur le bien de A | refusé | refusé (23503, clé composée) |
| 10 | B écrit une ligne au nom de A | refusé | refusé (42501, RLS) |
| 11 | anon, bon jeton | le rapport | 1 ligne (Bien A, dû 100 000, payé 40 000, en retard) |
| 12 | anon, mauvais jeton | 0 | 0 |
| 13 | anon, jeton de moins de 32 caractères | 0 | 0 |
| 14 | anon lit la table `proprietaires` | refusé | refusé (42501) |
| 15 | anon lance `generer_echeances` | refusé | refusé (42501) |

Conseillers Supabase : `rapport_proprietaire` est SECURITY DEFINER et ouvert à anon, c'est voulu
(page publique sans compte, filtrée par le jeton). « Leaked password protection » se règle dans le
tableau de bord (plan payant). Index inutilisé : normal, la base est vide.

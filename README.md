# Loyo

Les loyers de ton agence, sous contrôle. Pour les agences qui gèrent 30 à 200 logements, Loyo montre chaque matin
qui n'a pas payé, relance en un clic sur WhatsApp et envoie le rapport au propriétaire.

## Démarrer

1. `npm install`
2. Copie `.env.example` en `.env.local` et remplis l'adresse et la clé publique Supabase.
3. `npm run dev`, puis ouvre http://localhost:3000

## Vérifier

`npm run verifier` lance le lint, les types et la construction.

## Base de données

Les migrations sont dans `supabase/migrations/` (0001, 0002…). Une migration appliquée ne se modifie jamais :
on en crée une nouvelle.

Voir `CLAUDE.md` pour les règles du projet et `docs/cahier-des-charges.md` pour le produit.

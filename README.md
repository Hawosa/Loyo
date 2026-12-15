# Loyo

Le suivi des loyers pour les agences immobilières au Sénégal (Dakar et toutes les régions).

## Démarrer
1. `npm install`
2. Copier `.env.example` en `.env.local` et y mettre l'adresse et la clé publique (publishable) du projet Supabase.
3. `npm run dev` puis ouvrir http://localhost:3000

## Vérifier
`npm run verifier` (lint, types, build).

## Base de données
Les migrations sont dans `supabase/migrations/`. Voir `docs/cahier-des-charges.md`.

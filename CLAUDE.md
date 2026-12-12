# Loyo · règles du projet

@AGENTS.md

Loyo : suivi des loyers pour les agences immobilières (Abidjan, puis Douala, Kinshasa).
Cahier des charges : `docs/cahier-des-charges.md`.

## Sécurité
- Un compte = une agence. Chaque table a `user_id`, la RLS activée et 4 policies (select, insert, update, delete).
- Les références entre tables sont des clés étrangères COMPOSÉES `(x_id, user_id)`.
- Ne jamais modifier une migration déjà appliquée : créer la suivante (0004, 0005…).
- Jamais de clé dans le code ni dans git. Seule la clé PUBLIQUE (publishable) est utilisée. Jamais la clé secrète.
- Chaque page protégée et chaque Server Action appelle `exigerUtilisateur()` (src/lib/auth.ts).
- Chaque champ est validé côté serveur (src/lib/validation.ts), avec un message utile en français.
- Le rapport propriétaire passe uniquement par la fonction `rapport_proprietaire` (jeton de 64 caractères).

## Next.js 16
- Le middleware s'appelle `src/proxy.ts` (fonction `proxy`).
- `params` et `searchParams` sont des Promise : toujours `await`.
- Types de route globaux : `PageProps<"/chemin">`, `LayoutProps<"/chemin">`.

## Design
- Jetons de couleur uniquement (src/app/globals.css) : aucune couleur Tailwind brute, aucun dégradé.
- Un seul accent (bleu pétrole). Statuts : succes (payé), alerte (partiel), danger (en retard).
- Montants : toujours `formaterMontant()` et la classe `chiffres`.
- Mobile d'abord, zones tactiles de 44 px (`min-h-11`), tutoiement, phrases courtes.
- Pas d'emojis dans les titres, pas de faux témoignages, pas de textes creux.

## Avant de dire « fini »
`npm run verifier` (lint, types, build) doit passer.

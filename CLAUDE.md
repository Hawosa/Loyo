# Loyo · règles du projet

@AGENTS.md

## Sécurité
- Jamais de clé, de mot de passe ni de contenu de `.env.local` dans le code, les logs ou les commits.
- La clé secrète Supabase n'est jamais utilisée par l'application. Seule la clé publique (publishable) est utilisée, la sécurité repose sur la RLS.
- Chaque table a `user_id`, la RLS et 4 policies. Les références entre tables passent par des clés étrangères composées `(x_id, user_id)`.
- Une migration appliquée n'est jamais modifiée : on en crée une nouvelle (0003, 0004…).
- Chaque Server Action et chaque page protégée appelle `exigerUtilisateur()` et valide ses champs côté serveur.

## Next.js 16
- `src/proxy.ts` (et non middleware.ts) rafraîchit la session et protège `/tableau-de-bord`.
- `params` et `searchParams` sont des `Promise` : toujours `await`.

## Design
- Uniquement les jetons de `src/app/globals.css` (accent, neutres, succes, alerte, danger). Aucune couleur Tailwind brute, aucun dégradé.
- Montants : `formaterMontant()` + classe `chiffres`.
- Tutoiement, phrases courtes, vocabulaire du métier (biens, baux, échéances).

## Commandes
- `npm run dev` : développement.
- `npm run verifier` : lint + types + build. Doit passer avant chaque livraison.

# SALL IMMOBILIER · Stratégie de sécurité

Statut : **proposition à valider** (phase 1).

## 1. Ce qu'on protège, et contre qui

| Bien à protéger | Menace principale |
|---|---|
| Données d'une agence (biens, locataires, montants, téléphones) | Une autre agence, un ancien employé, un visiteur anonyme |
| Historique financier | Modification ou suppression (erreur, fraude interne) |
| Rôles et accès | Un employé qui tente de s'attribuer plus de droits |
| Rapports propriétaires | Quelqu'un qui devine ou récupère un lien |
| Comptes | Mots de passe faibles ou divulgués |

## 2. Défense en profondeur (plusieurs barrières)

| Barrière | Rôle | Si elle tombe… |
|---|---|---|
| 1. `proxy.ts` | Redirige les non‑connectés hors de l'espace privé | …la page 2 refuse |
| 2. `exigerMembre(permission)` dans chaque page et Server Action | Session vérifiée auprès de Supabase, appartenance active, permission | …la base refuse |
| 3. Validation serveur des entrées | Formats, longueurs, listes de valeurs | …les contraintes `CHECK` refusent |
| 4. **RLS** sur toutes les tables | Chaque ligne n'est visible / modifiable que par un membre actif autorisé de **son** agence | …les clés composées refusent les liens croisés |
| 5. Clés étrangères composées `(id, agence_id)` | Impossible de relier deux agences, même avec une requête fabriquée | — |
| 6. Fonctions transactionnelles | Pas d'état incohérent, verrous anti‑double‑clic | — |
| 7. Journal d'activité non modifiable | Toute opération sensible laisse une trace | — |

## 3. Authentification

- Supabase Auth, e‑mail + mot de passe (8 caractères minimum, **protection contre les mots de passe divulgués activée**).
- Confirmation de l'adresse e‑mail obligatoire.
- Sessions vérifiées côté serveur (`getUser()` / `getClaims()`), jamais à partir de données envoyées par le navigateur.
- Déconnexion, mot de passe oublié, messages d'erreur qui ne révèlent pas si un compte existe.
- E‑mails envoyés via Resend (domaine vérifié, SPF/DKIM).

## 4. RLS : forme des politiques

```sql
-- Lecture : membre actif de l'agence de la ligne
create policy biens_lecture on public.biens for select to authenticated
  using ((select public.a_la_permission(agence_id, 'biens.voir')));
-- Écriture : permission précise
create policy biens_creation on public.biens for insert to authenticated
  with check ((select public.a_la_permission(agence_id, 'biens.creer')));
```

- Aucune politique `delete` sur les tables financières (`echeances`, `paiements_loyer`, `journaux_activite`, `historique_roles`).
- Aucune politique `update` sur `paiements_loyer` et `journaux_activite`.
- `anon` n'a **aucun** droit sur les tables ; seulement `EXECUTE` sur `rapport_proprietaire` et `accepter_invitation` (qui exige aussi une session).
- Le `(select …)` autour de la fonction permet à PostgreSQL de ne l'évaluer qu'une fois par requête (performance).

## 5. Audit des fonctions `SECURITY DEFINER`

Une fonction `SECURITY DEFINER` s'exécute avec les droits de son créateur et **contourne la RLS**. Chacune doit cocher toute la liste :

| Contrôle | Pourquoi |
|---|---|
| `set search_path = ''` et noms qualifiés `public.x` | Empêche de détourner la fonction avec un objet piégé |
| Vérifie `auth.uid()` et l'appartenance / le rôle **à l'intérieur** | Elle ne peut pas compter sur la RLS |
| Vérifie chaque paramètre (non nul, format, longueur) | Pas de comportement inattendu |
| Aucun SQL dynamique construit avec des entrées (`format('%I')`/`%L` sinon) | Pas d'injection SQL |
| `revoke execute … from public` puis `grant` au strict nécessaire | Surface minimale |
| Ne renvoie que les colonnes nécessaires | Pas de fuite |
| Test dédié dans `supabase/tests/` | Preuve |

Fonctions concernées : `a_la_permission`, `creer_agence`, `inviter_membre`, `accepter_invitation`, `revoquer_invitation`, `changer_role`, `desactiver_membre`, `rapport_proprietaire`, trigger d'inscription.

## 6. Jetons (rapports et invitations)

- 32 octets aléatoires (`gen_random_bytes(32)`), encodés en hexadécimal (64 caractères).
- **Stockés hachés** (SHA‑256) ; le jeton en clair n'est montré qu'une fois (lien à copier / envoyer).
- Expiration (rapports : 6 mois par défaut ; invitations : 7 jours), révocation immédiate.
- Un jeton invalide, expiré ou révoqué donne **exactement** la même réponse « lien invalide » (aucune information).
- Pages publiques : `noindex`, `Referrer-Policy: no-referrer`, pas de mise en cache.
- Le rapport ne montre que : nom du propriétaire, nom de l'agence, ses biens dans cette agence, montants dus/payés/restants, statuts, mois autorisés. Ni téléphone du locataire, ni données d'autres propriétaires.

## 7. Relances WhatsApp

- Lien `https://wa.me/<numéro>?text=…` construit côté serveur, ouvert **uniquement** par un clic de l'utilisateur.
- Numéros normalisés au format international (+221 par défaut).
- Le message contient seulement : prénom, mois, montant, adresse du bien, nom de l'agence.

## 8. Secrets et configuration

- Seules variables côté navigateur : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
- La clé `service_role` n'est **jamais** utilisée par l'application, ni stockée dans Vercel.
- `.env*` ignoré par git ; vérification automatique de l'absence de secrets avant chaque PR.
- Les préversions Vercel pointent vers le projet de test.
- Dépôt GitHub à passer en **privé** (action de Sall).

## 9. En‑têtes HTTP

Déjà en place : `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. À ajouter : `Content-Security-Policy` (scripts et connexions limités au site et à Supabase), `Strict-Transport-Security`.

## 10. Données personnelles (Sénégal)

Les données de locataires et propriétaires sont des données personnelles au sens de la loi sénégalaise n° 2008‑12. À prévoir avant la commercialisation, avec un juriste : politique de confidentialité, mentions légales, formalités auprès de la CDP (Commission de protection des données personnelles), durée de conservation, contrat de sous‑traitance avec les agences clientes. Hébergement actuel : Paris (UE), à mentionner.

## 11. Sauvegardes et continuité

Le plan Supabase gratuit n'a **aucune sauvegarde automatique** et se met en pause après 7 jours d'inactivité. **Supabase Pro est obligatoire avant d'enregistrer de vraies données d'agence** (sauvegardes quotidiennes). D'ici là, la production ne contient que des données d'exemple.

## 12. Correctifs prioritaires issus de l'audit

| Audit | Correctif | Migration |
|---|---|---|
| S1 un compte = une agence | Agences + membres + RLS par permission | 0003, 0004 |
| S2 cascade qui efface les paiements | `on delete restrict` + archivage | 0004 |
| S3 paiements modifiables | Retrait `update`/`delete`, contre‑écritures | 0005 |
| S4 double encaissement | `enregistrer_paiement` avec verrou | 0005 |
| S6/S7 jetons en clair, historique illimité | `jetons_rapports` hachés + `mois_min` | 0006 |
| S8 échéances créées à l'affichage | pg_cron + génération à la création du bail | 0008 |
| S10 chevauchement de baux | Contrainte d'exclusion | 0008 |
| S12 mots de passe divulgués | Réglage Supabase Auth | — |

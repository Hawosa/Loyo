# Revue de sécurité de Loyo

Relis le code comme un auditeur. Pour chaque point, vérifie et corrige :

1. Chaque Server Action (`"use server"`) appelle `exigerUtilisateur()` avant toute lecture ou écriture.
2. Chaque page sous `/tableau-de-bord` appelle `exigerUtilisateur()`.
3. Aucun identifiant reçu du navigateur n'est utilisé sans validation (`uuid()`), et aucune requête ne contourne la RLS.
4. Aucune clé secrète, aucun `service_role`, aucun mot de passe dans le code. `.env.local` n'est pas suivi par git.
5. Chaque champ de formulaire est validé côté serveur (type, longueur, liste de valeurs).
6. Les redirections ne vont que vers des chemins internes (pas d'URL fournie par l'utilisateur).
7. Le rapport public ne passe que par `rapport_proprietaire` ; il ne révèle rien d'autre ; la page est en `noindex` et sans Referer.
8. Les liens externes (`wa.me`) utilisent `rel="noopener noreferrer"` et un texte encodé.
9. Les messages d'erreur n'exposent pas de détail technique.
10. La limite du plan (`limiteBiens`) est vérifiée côté serveur.

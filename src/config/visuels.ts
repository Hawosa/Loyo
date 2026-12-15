/**
 * Photos immobilières du site. Déposer les fichiers dans `public/images/`
 * puis renseigner `src` (ex. "/images/accueil.jpg"). Sans photo (null),
 * l'emplacement affiche un décor graphique vert profond et or.
 */
export type Visuel = { src: string; alt: string } | null;

export const visuels: Record<"accueil" | "connexion" | "bienvenue", Visuel> = {
  accueil: null,
  connexion: null,
  bienvenue: null,
};

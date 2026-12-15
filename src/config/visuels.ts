/**
 * Photos immobilières du site. Déposer les fichiers dans `public/images/`
 * puis renseigner `src` (ex. "/images/accueil.jpg"). Sans photo (null),
 * l'emplacement affiche un décor graphique vert profond et or.
 *
 * Photos libres sous licence Unsplash (https://unsplash.com/license) :
 * usage commercial autorisé, crédit non obligatoire mais donné ici.
 * - accueil   : Elijah (@alelijah), Dakar, Sénégal — https://unsplash.com/photos/j_3K5I-GF6I
 * - connexion : Jonathan Borba (@jonathanborba) — https://unsplash.com/photos/yS4-e5z0mIo
 * - bienvenue : Luis J. Corniel (@luisjcorniel) — https://unsplash.com/photos/bJGBQj5cf6w
 */
export type Visuel = { src: string; alt: string; credit?: string } | null;

export const visuels: Record<"accueil" | "connexion" | "bienvenue", Visuel> = {
  accueil: {
    src: "/images/accueil-dakar.jpg",
    alt: "Façade d'un immeuble moderne à Dakar sous un ciel bleu",
    credit: "Photo : Elijah / Unsplash",
  },
  connexion: {
    src: "/images/connexion-villa.jpg",
    alt: "Villa blanche avec jardin tropical et palmier",
    credit: "Photo : Jonathan Borba / Unsplash",
  },
  bienvenue: {
    src: "/images/bienvenue-salon.jpg",
    alt: "Salon lumineux aux tons naturels, meublé avec soin",
    credit: "Photo : Luis J. Corniel / Unsplash",
  },
};

/**
 * Photos immobilières du site. Déposer les fichiers dans `public/images/`
 * puis renseigner `src` (ex. "/images/accueil.jpg"). Sans photo (null),
 * l'emplacement affiche un décor graphique vert profond et or.
 *
 * Photos libres sous licence Unsplash (https://unsplash.com/license) :
 * usage commercial autorisé, crédit non obligatoire. Le crédit n'est pas
 * affiché sur le site (choix du 15/12/2026) ; il reste noté ici.
 * - accueil   : Elijah (@alelijah), Dakar, Sénégal — https://unsplash.com/photos/j_3K5I-GF6I
 * - connexion : Jonathan Borba (@jonathanborba) — https://unsplash.com/photos/yS4-e5z0mIo
 * - bienvenue : Luis J. Corniel (@luisjcorniel) — https://unsplash.com/photos/bJGBQj5cf6w
 * - galerie immeubles  : Rosalie Gdy (@rosaliegdy) — https://unsplash.com/photos/JEFUw7oJ30E
 * - galerie résidences : Agnieszka Stankiewicz (@dubai_love_story) — https://unsplash.com/photos/rf0X6UZWe6E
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

/** Galerie de l'accueil : les types de biens que gèrent les agences. */
export const galerie: { titre: string; texte: string; visuel: NonNullable<Visuel> }[] = [
  {
    titre: "Immeubles de rapport",
    texte: "Des dizaines de logements, un seul tableau des loyers.",
    visuel: {
      src: "/images/immeuble-balcons.jpg",
      alt: "Immeuble moderne aux balcons en saillie, lumière dorée",
      credit: "Photo : Rosalie Gdy / Unsplash",
    },
  },
  {
    titre: "Villas",
    texte: "Les baux longs et les propriétaires exigeants.",
    visuel: {
      src: "/images/connexion-villa.jpg",
      alt: "Villa blanche avec jardin tropical et palmier",
      credit: "Photo : Jonathan Borba / Unsplash",
    },
  },
  {
    titre: "Appartements meublés",
    texte: "Les entrées, les sorties et les cautions, sans oubli.",
    visuel: {
      src: "/images/bienvenue-salon.jpg",
      alt: "Salon lumineux aux tons naturels, meublé avec soin",
      credit: "Photo : Luis J. Corniel / Unsplash",
    },
  },
  {
    titre: "Résidences",
    texte: "Plusieurs propriétaires, un rapport clair pour chacun.",
    visuel: {
      src: "/images/residence-patio.jpg",
      alt: "Patio d'une résidence avec bassin et palmiers",
      credit: "Photo : Agnieszka Stankiewicz / Unsplash",
    },
  },
];

/** Diaporama de la grande photo d'accueil (la première est chargée en priorité). */
export const diaporama: { src: string; alt: string }[] = [
  visuels.accueil ?? { src: "/images/accueil-dakar.jpg", alt: "Immeuble moderne à Dakar" },
  galerie[0].visuel,
  galerie[3].visuel,
  galerie[1].visuel,
];

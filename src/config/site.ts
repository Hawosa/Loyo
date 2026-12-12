export const site = {
  nom: "Loyo",
  slogan: "Les loyers de ton agence, sous contrôle",
  description:
    "Loyo montre chaque matin qui n'a pas payé, relance en un clic sur WhatsApp et envoie le rapport au propriétaire. Pour les agences qui gèrent 30 à 200 logements.",
  pays: "Côte d'Ivoire",
  devise: "FCFA",
  contact: "[À COMPLÉTER]",
  adresse: "[À COMPLÉTER]",
} as const;

/** La structure gratuit / pro est celle sur laquelle s'appuiera le paiement. */
export const plans = {
  gratuit: {
    id: "gratuit",
    nom: "Découverte",
    prix: 0,
    limiteBiens: 5,
    description: "Pour essayer Loyo sur quelques logements.",
  },
  pro: {
    id: "pro",
    nom: "Agence",
    prix: 15000,
    limiteBiens: 40,
    description: "Pour une agence qui gère son portefeuille au quotidien.",
  },
} as const;

export type IdPlan = keyof typeof plans;

/** Au-delà du plan Agence : sur demande. */
export const planSurDemande = {
  nom: "Grand portefeuille",
  prixIndicatif: 30000,
  limiteBiens: 150,
} as const;

export function planDe(id: string | null | undefined) {
  return id === "pro" ? plans.pro : plans.gratuit;
}

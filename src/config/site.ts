export const site = {
  nom: "Loyo",
  slogan: "Les loyers de ton agence, sous contrôle",
  description:
    "Pour les agences qui gèrent 30 à 200 logements, Loyo montre chaque matin qui n'a pas payé, relance en un clic sur WhatsApp et envoie le rapport au propriétaire.",
  pays: "Côte d'Ivoire",
  devise: "FCFA",
  contact: "[À COMPLÉTER]",
  adresse: "[À COMPLÉTER]",
  plans: {
    gratuit: {
      nom: "Découverte",
      prix: 0,
      limiteBiens: 5,
      description: "Pour essayer Loyo sur quelques biens.",
      inclus: [
        "Jusqu'à 5 biens",
        "Tableau des loyers du mois",
        "Relance WhatsApp en un clic",
        "Rapport en ligne pour chaque propriétaire",
      ],
    },
    pro: {
      nom: "Agence",
      prix: 15000,
      limiteBiens: 40,
      description: "Pour une agence qui gère son portefeuille au quotidien.",
      inclus: [
        "Jusqu'à 40 biens",
        "Tout le plan Découverte",
        "Historique de tous les mois",
        "Aide par WhatsApp",
      ],
    },
  },
  // Au-delà de 40 biens : sur demande.
  surDemande: {
    nom: "Grand portefeuille",
    prixIndicatif: 30000,
    limiteBiens: 150,
  },
} as const;

export type CodePlan = keyof typeof site.plans;

export function limiteBiens(plan: string | null | undefined): number {
  return plan === "pro" ? site.plans.pro.limiteBiens : site.plans.gratuit.limiteBiens;
}

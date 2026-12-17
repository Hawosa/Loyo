/** État affiché d'un abonnement, calculé (jamais enregistré). */
export const ETATS = ["essai", "actif", "expire_bientot", "expire", "inactif"] as const;
export type Etat = (typeof ETATS)[number];

export const LIBELLES_ETAT: Record<Etat, string> = {
  essai: "Essai",
  actif: "Actif",
  expire_bientot: "Expire bientôt",
  expire: "Expiré",
  inactif: "Inactif",
};

const JOUR = 86_400_000;

/**
 * - suspendu ou sans abonnement → Inactif
 * - date de fin passée → Expiré
 * - essai en cours → Essai
 * - actif qui finit dans 7 jours ou moins → Expire bientôt
 * - sinon → Actif
 */
export function etatAbonnement(statut: string | null, fin: string | null, maintenant = Date.now()): Etat {
  if (!statut || !fin || statut === "suspendu") return "inactif";
  const t = new Date(fin).getTime();
  if (t <= maintenant) return "expire";
  if (statut === "essai") return "essai";
  if (t - maintenant <= 7 * JOUR) return "expire_bientot";
  return "actif";
}

/** Abonné payant : état Actif ou Expire bientôt, sur un plan au prix supérieur à 0. */
export function estPayant(statut: string | null, fin: string | null, prix: number | null, maintenant = Date.now()) {
  const e = etatAbonnement(statut, fin, maintenant);
  return (e === "actif" || e === "expire_bientot") && (prix ?? 0) > 0;
}

/** Dernier signe de vie : la plus récente des deux dates. */
export function derniereVue(connexion: string | null, activite: string | null): string | null {
  if (!connexion) return activite;
  if (!activite) return connexion;
  return new Date(connexion) > new Date(activite) ? connexion : activite;
}

export const LIBELLES_ACTION: Record<string, string> = {
  activer: "Activation 30 jours",
  prolonger: "Prolongation 30 jours",
  changer_plan: "Changement de plan",
  suspendre: "Suspension",
};

export const LIBELLES_FOURNISSEUR: Record<string, string> = {
  manuel: "Manuel",
  wave: "Wave",
  orange_money: "Orange Money",
};

export const LIBELLES_STATUT_PAIEMENT: Record<string, string> = {
  valide: "Validé",
  a_verifier: "À vérifier",
  annule: "Annulé",
};

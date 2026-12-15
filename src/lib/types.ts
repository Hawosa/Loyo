import type { Database } from "./database.types";

export type { Database };

type T = Database["public"]["Tables"];

export type Profil = T["profils"]["Row"];
export type Proprietaire = T["proprietaires"]["Row"];
export type Bien = T["biens"]["Row"];
export type Locataire = T["locataires"]["Row"];
export type Bail = T["baux"]["Row"];
export type Echeance = T["echeances"]["Row"];
export type PaiementLoyer = T["paiements_loyer"]["Row"];
export type PhotoBien = T["photos_biens"]["Row"];
export type VueEcheance = Database["public"]["Views"]["vue_echeances"]["Row"];
export type LigneRapport =
  Database["public"]["Functions"]["rapport_proprietaire"]["Returns"][number];

export const STATUTS = ["en_retard", "partielle", "a_venir", "payee"] as const;
export type Statut = (typeof STATUTS)[number];

export const TYPES_BIEN = ["studio", "appartement", "villa", "magasin", "bureau"] as const;
export type TypeBien = (typeof TYPES_BIEN)[number];

export const MOYENS = ["especes", "mobile_money", "virement"] as const;
export type Moyen = (typeof MOYENS)[number];

/** Résultat standard d'une Server Action utilisée avec useActionState. */
export type EtatAction = {
  ok?: boolean;
  message?: string;
  erreurs?: Record<string, string>;
};

export type Statut = "payee" | "partielle" | "en_retard" | "a_venir";

export const STATUTS: Record<Statut, { libelle: string; ordre: number }> = {
  en_retard: { libelle: "En retard", ordre: 0 },
  partielle: { libelle: "Partiel", ordre: 1 },
  a_venir: { libelle: "À venir", ordre: 2 },
  payee: { libelle: "Payé", ordre: 3 },
};

export function estStatut(v: unknown): v is Statut {
  return typeof v === "string" && v in STATUTS;
}

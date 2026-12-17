import type { Json } from "@/lib/database.types";
import { formaterDateLongue, formaterMontant } from "@/lib/format";

const NOMS_PLAN: Record<string, string> = { decouverte: "Découverte", agence: "Agence", developpement: "Développement" };
const plan = (v: unknown) => NOMS_PLAN[String(v)] ?? String(v ?? "");

/** Résumé lisible d'une ligne du journal. */
export function detailsJournal(action: string, details: Json): string {
  const d = (details && typeof details === "object" && !Array.isArray(details) ? details : {}) as Record<string, unknown>;
  const motif = d.motif ? ` · motif : ${String(d.motif)}` : "";
  switch (action) {
    case "activer":
      return `Plan ${plan(d.plan)} · ${formaterMontant(Number(d.montant ?? 0))} · réf. ${String(d.reference ?? "")} · jusqu'au ${formaterDateLongue(String(d.fin ?? ""))}`;
    case "prolonger":
      return `Fin repoussée au ${formaterDateLongue(String(d.fin ?? ""))}${motif}`;
    case "changer_plan":
      return `${plan(d.ancien_plan)} → ${plan(d.plan)}`;
    case "suspendre":
      return `Abonnement suspendu${motif}`;
    default:
      return "";
  }
}

import type { ReactNode } from "react";
import { STATUTS, estStatut } from "@/lib/statut";

/** Classes partagées. Zones tactiles d'au moins 44 px. */
export const styles = {
  bouton:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-sur-accent transition-opacity hover:opacity-90 disabled:opacity-60",
  boutonSecondaire:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-bordure bg-surface px-4 text-sm font-medium text-texte transition-colors hover:bg-surface-2 disabled:opacity-60",
  boutonDanger:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-bordure bg-surface px-4 text-sm font-medium text-danger transition-colors hover:bg-danger-doux disabled:opacity-60",
  lien: "font-medium text-accent underline-offset-4 hover:underline",
  champ:
    "block min-h-11 w-full rounded-lg border border-bordure bg-surface px-3 text-base text-texte placeholder:text-texte-doux focus:border-accent focus:outline-none",
  carte: "rounded-xl border border-bordure bg-surface",
  libelle: "mb-1.5 block text-sm font-medium text-texte",
  aide: "mt-1 text-sm text-texte-doux",
};

const COULEURS_STATUT: Record<string, string> = {
  payee: "bg-succes-doux text-succes",
  partielle: "bg-alerte-doux text-alerte",
  en_retard: "bg-danger-doux text-danger",
  a_venir: "bg-surface-2 text-texte-doux",
  vacant: "bg-surface-2 text-texte-doux",
};

/** Badge de statut : couleur ET texte (jamais la couleur seule). */
export function BadgeStatut({ statut }: { statut: string | null | undefined }) {
  const cle = statut ?? "a_venir";
  const libelle = estStatut(cle) ? STATUTS[cle].libelle : cle === "vacant" ? "Vacant" : "—";
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${COULEURS_STATUT[cle] ?? COULEURS_STATUT.a_venir}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {libelle}
    </span>
  );
}

export function EnTete({ titre, description, actions }: { titre: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{titre}</h1>
        {description ? <p className="mt-1 text-sm text-texte-doux">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function EtatVide({ titre, texte, children }: { titre: string; texte: string; children?: ReactNode }) {
  return (
    <div className={`${styles.carte} px-6 py-12 text-center`}>
      <h2 className="text-lg font-semibold">{titre}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-texte-doux">{texte}</p>
      {children ? <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">{children}</div> : null}
    </div>
  );
}

export function Message({ type = "info", children }: { type?: "info" | "erreur" | "succes"; children: ReactNode }) {
  const c =
    type === "erreur"
      ? "border-danger/30 bg-danger-doux text-danger"
      : type === "succes"
        ? "border-succes/30 bg-succes-doux text-succes"
        : "border-bordure bg-surface-2 text-texte";
  return (
    <p role={type === "erreur" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${c}`}>
      {children}
    </p>
  );
}

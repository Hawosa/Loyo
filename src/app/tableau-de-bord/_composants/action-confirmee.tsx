"use client";

import { useActionState } from "react";
import { bouton } from "@/components/ui/classes";
import type { EtatAction } from "@/lib/types";

/** Bouton qui demande confirmation puis appelle une Server Action (suppression, régénération…). */
export function ActionConfirmee({
  action,
  champs,
  libelle,
  confirmation,
  variante = "danger",
}: {
  action: (etat: EtatAction, fd: FormData) => Promise<EtatAction>;
  champs: Record<string, string>;
  libelle: string;
  confirmation: string;
  variante?: keyof typeof bouton;
}) {
  const [etat, envoyer, enCours] = useActionState(action, {});
  return (
    <form
      action={envoyer}
      onSubmit={(e) => {
        if (!window.confirm(confirmation)) e.preventDefault();
      }}
    >
      {Object.entries(champs).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" disabled={enCours} className={bouton[variante]}>
        {enCours ? "Un instant…" : libelle}
      </button>
      {etat.message ? (
        <p role={etat.ok ? "status" : "alert"} className={`mt-2 text-sm ${etat.ok ? "text-succes" : "text-danger"}`}>
          {etat.message}
        </p>
      ) : null}
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { bouton } from "@/components/ui/classes";
import { chargerExemple } from "../_actions/exemple";

export function BoutonExemple() {
  const [etat, action, enCours] = useActionState(chargerExemple, {});
  return (
    <form action={action}>
      <button type="submit" disabled={enCours} className={bouton.secondaire}>
        {enCours ? "Chargement de l'exemple…" : "Charger l'exemple Kaya Immo"}
      </button>
      {etat.message ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {etat.message}
        </p>
      ) : null}
    </form>
  );
}

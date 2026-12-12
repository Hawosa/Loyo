"use client";

import { bouton } from "@/components/ui/classes";

export function BoutonImprimer() {
  return (
    <button type="button" onClick={() => window.print()} className={bouton.secondaire}>
      Imprimer
    </button>
  );
}

"use client";

import { useState } from "react";
import { bouton } from "@/components/ui/classes";

export function LienRapport({ lien, lienWhatsApp }: { lien: string; lienWhatsApp: string }) {
  const [copie, setCopie] = useState(false);
  async function copier() {
    try {
      await navigator.clipboard.writeText(lien);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      window.prompt("Copie ce lien :", lien);
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={copier} className={bouton.principal}>
        {copie ? "Lien copié" : "Copier le lien du rapport"}
      </button>
      <a href={lienWhatsApp} target="_blank" rel="noopener noreferrer" className={bouton.secondaire}>
        Envoyer par WhatsApp
      </a>
      <span role="status" className="sr-only">
        {copie ? "Lien copié dans le presse-papiers" : ""}
      </span>
    </div>
  );
}

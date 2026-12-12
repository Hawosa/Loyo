"use client";

import { useState } from "react";
import { styles } from "./ui";

export function CopierLien({ lien, libelle = "Copier le lien du rapport" }: { lien: string; libelle?: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <button
      type="button"
      className={styles.boutonSecondaire}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(lien);
          setCopie(true);
          setTimeout(() => setCopie(false), 2500);
        } catch {
          window.prompt("Copie ce lien :", lien);
        }
      }}
    >
      <span aria-live="polite">{copie ? "Lien copié" : libelle}</span>
    </button>
  );
}

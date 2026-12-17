"use client";

import { AlertTriangle } from "lucide-react";
import { bouton, carte } from "@/components/ui/classes";

/** Erreur : ce qui s'est passé + quoi faire. */
export default function ErreurAdmin({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <div className={`${carte} mx-auto mt-6 max-w-lg p-6`} role="alert">
      <AlertTriangle size={18} strokeWidth={1.75} aria-hidden="true" className="text-danger" />
      <h1 className="mt-2 font-serif text-xl font-medium">Les données n&apos;ont pas pu être chargées</h1>
      <p className="mt-2 text-texte-doux">
        Le serveur ou la base de données n&apos;a pas répondu. Réessayez dans un instant ; si cela continue, vérifiez l&apos;état du projet Supabase.
      </p>
      {digest ? <p className="chiffres mt-2 text-[12px] text-texte-doux">Code à transmettre : {digest}</p> : null}
      <button type="button" onClick={() => retry()} className={`${bouton.principal} mt-5`}>
        Réessayer
      </button>
    </div>
  );
}

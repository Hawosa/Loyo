import { site } from "@/config/site";

/** Symbole Loyo : un L dessiné comme l'encadrement d'une porte, avec le battant et son trou de serrure. */
export function SymboleLoyo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`fill-accent ${className}`}>
      <path
        fillRule="evenodd"
        d="M5 3h7v19h15v7H5V3Zm10 0h12v16H15V3Zm6 4.5a2 2 0 0 0-1 3.73V15h2v-3.77A2 2 0 0 0 21 7.5Z"
      />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <SymboleLoyo />
      <span className="text-lg font-semibold tracking-tight text-texte">{site.nom}</span>
    </span>
  );
}

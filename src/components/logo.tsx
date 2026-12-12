/**
 * Symbole Loyo : un « L » épais qui dessine l'angle d'une porte,
 * et un rond qui évoque la poignée ou la tête d'une clé.
 * Une seule couleur, lisible à 16 px.
 */
export function SymboleLoyo({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`fill-accent ${className}`} aria-hidden="true" focusable="false">
      <path d="M4 2.5h5.5v14H20V22H4z" />
      <circle cx="16.25" cy="8.25" r="3.25" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-tight text-texte ${className}`}>
      <SymboleLoyo className="size-6" />
      <span className="text-lg">Loyo</span>
    </span>
  );
}

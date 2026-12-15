/**
 * Monogramme Sall Immobilier : un S sous un toit, dans un carré vert profond
 * bordé d'un filet or champagne. Lisible sur fond clair comme sur la barre verte.
 */
export function SymboleLoyo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect x="0.5" y="0.5" width="31" height="31" rx="4" className="fill-nav-fond stroke-or" />
      <path d="M9 12.5 16 7l7 5.5" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="stroke-or" />
      <path
        d="M19.6 15.6c-.5-1-1.8-1.6-3.5-1.6-2.1 0-3.4 1-3.4 2.3 0 3.2 7 1.6 7 4.8 0 1.5-1.4 2.4-3.6 2.4-1.9 0-3.2-.7-3.8-1.9"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
        className="stroke-nav-actif"
      />
    </svg>
  );
}

/** Logo complet. `inverse` : posé sur la barre vert profond. */
export function Logo({ className = "", inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`} aria-label="Sall Immobilier">
      <SymboleLoyo />
      <span aria-hidden="true" className="flex flex-col whitespace-nowrap">
        <span className={`font-serif text-[18px] leading-none font-semibold tracking-[0.16em] ${inverse ? "text-nav-actif" : "text-texte"}`}>
          SALL
        </span>
        <span className={`mt-1.5 text-[9px] leading-none font-medium tracking-[0.34em] ${inverse ? "text-or" : "text-or-texte"}`}>
          IMMOBILIER
        </span>
      </span>
    </span>
  );
}

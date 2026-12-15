/** Symbole Sall Immobilier : un toit au-dessus d'un S, dans un carré arrondi. */
export function SymboleLoyo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="7" className="fill-accent" />
      <path d="M8 12.5 16 6l8 6.5" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-sur-accent" />
      <path
        d="M20.5 15.2c-.6-1.2-2.2-2-4.3-2-2.6 0-4.2 1.2-4.2 2.9 0 4 8.6 2 8.6 6 0 1.8-1.7 3-4.4 3-2.3 0-4-.9-4.7-2.4"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        className="stroke-sur-accent"
      />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <SymboleLoyo />
      <span className="whitespace-nowrap text-lg font-semibold tracking-tight text-texte">
        Sall <span className="text-accent">Immobilier</span>
      </span>
    </span>
  );
}

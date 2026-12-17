/** Squelette pendant le chargement d'une page admin. */
export default function ChargementAdmin() {
  const barre = "animate-pulse rounded bg-surface-2 motion-reduce:animate-none";
  return (
    <div role="status" aria-label="Chargement en cours">
      <div className="mb-7 border-b border-bordure pb-6">
        <div className={`${barre} h-3 w-16`} />
        <div className={`${barre} mt-3 h-8 w-56`} />
        <div className={`${barre} mt-3 h-4 w-72 max-w-full`} />
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-bordure bg-bordure lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-surface p-5">
            <div className={`${barre} h-3 w-24`} />
            <div className={`${barre} mt-3 h-7 w-20`} />
            <div className={`${barre} mt-2 h-3 w-28`} />
          </div>
        ))}
      </div>
      <div className="mt-6 space-y-px overflow-hidden rounded-lg border border-bordure bg-bordure">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 bg-surface px-5 py-4">
            <div className={`${barre} h-4 flex-1`} />
            <div className={`${barre} h-5 w-16 rounded-full`} />
          </div>
        ))}
      </div>
      <span className="sr-only">Chargement…</span>
    </div>
  );
}

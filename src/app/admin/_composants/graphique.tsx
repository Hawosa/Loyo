import { formaterDate } from "@/lib/format";

/** Barres SVG faites main : une barre par jour, axe discret, total lisible au survol (title). */
export function GraphiqueInscriptions({ jours }: { jours: { date: string; n: number }[] }) {
  const max = Math.max(1, ...jours.map((j) => j.n));
  const L = 600;
  const H = 160;
  const pas = L / jours.length;
  const largeur = Math.max(4, pas - 6);
  const total = jours.reduce((s, j) => s + j.n, 0);

  return (
    <figure>
      <div className="mb-1 flex justify-between text-[12px] text-texte-doux"><span>Par jour</span><span className="chiffres">max. {max}</span></div>
      <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Inscriptions par jour sur 30 jours : ${total} au total, ${max} au maximum sur une journée.`} className="h-40 w-full">
        {/* lignes de repère */}
        {[0, 0.5, 1].map((f) => (
          <line key={f} x1={0} x2={L} y1={H - f * H + 0.5} y2={H - f * H + 0.5} className="stroke-bordure" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        {jours.map((j, i) => {
          const h = j.n === 0 ? 0 : Math.max(3, (j.n / max) * (H - 16));
          return (
            <g key={j.date}>
              <title>{`${formaterDate(j.date, true)} : ${j.n} inscription${j.n > 1 ? "s" : ""}`}</title>
              <rect x={i * pas + (pas - largeur) / 2} y={H - h} width={largeur} height={h} rx={2} className="fill-accent" />
              {j.n === 0 ? <rect x={i * pas + (pas - largeur) / 2} y={H - 1} width={largeur} height={1} className="fill-bordure-forte" /> : null}
            </g>
          );
        })}
      </svg>
      <div className="chiffres mt-1.5 flex justify-between text-[12px] text-texte-doux">
        <span>{formaterDate(jours[0].date)}</span>
        <span>{formaterDate(jours[jours.length - 1].date)}</span>
      </div>
      {total === 0 ? <figcaption className="mt-2 text-[13px] text-texte-doux">Aucune inscription sur la période.</figcaption> : null}
    </figure>
  );
}

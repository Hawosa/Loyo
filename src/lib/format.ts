const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** 150000 → « 150 000 FCFA ». Toujours utiliser cette fonction pour un montant. */
export function formaterMontant(montant: number | null | undefined, avecDevise = true): string {
  const texte = nombre.format(Math.round(montant ?? 0)).replace(/ | /g, " ");
  return avecDevise ? `${texte} FCFA` : texte;
}

/** "2026-12-01" → « décembre 2026 » */
export function formaterMois(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, 1)),
  );
}

/** "2026-12-05" → « 5 déc. » ou « 5 déc. 2026 » */
export function formaterDate(date: string, avecAnnee = false): string {
  const [a, m, j] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    ...(avecAnnee ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(new Date(Date.UTC(a, m - 1, j)));
}

/** Aujourd'hui à Abidjan (UTC+0), au format AAAA-MM-JJ. */
export function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Premier jour du mois courant, AAAA-MM-01. */
export function moisCourant(): string {
  return `${aujourdhui().slice(0, 7)}-01`;
}

/** Lit « 2026-12 » ou « 2026-12-01 » ; renvoie le premier du mois ou le mois courant. */
export function lireMois(valeur: string | string[] | undefined): string {
  const v = Array.isArray(valeur) ? valeur[0] : valeur;
  const m = v?.match(/^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/);
  if (!m) return moisCourant();
  const annee = Number(m[1]);
  if (annee < 2000 || annee > 2100) return moisCourant();
  return `${m[1]}-${m[2]}-01`;
}

/** Décale un mois AAAA-MM-01 de n mois. */
export function decalerMois(mois: string, n: number): string {
  const [a, m] = mois.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 10);
}

/** +2250700000001 → « +225 07 00 00 00 01 » (affichage seulement). */
export function formaterTelephone(tel: string | null | undefined): string {
  if (!tel) return "";
  if (tel.startsWith("+225") && tel.length === 14) {
    const r = tel.slice(4);
    return `+225 ${r.match(/.{2}/g)?.join(" ")}`;
  }
  return tel;
}

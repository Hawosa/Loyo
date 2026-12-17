const fmtMontant = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** 150000 → « 150 000 FCFA » (espaces insécables). */
export function formaterMontant(valeur: number | null | undefined, avecDevise = true): string {
  const n = Math.round(valeur ?? 0);
  const texte = fmtMontant.format(n).replace(/\s/g, " ");
  return avecDevise ? `${texte} FCFA` : texte;
}

/** « 2026-12-05 » → « 5 déc. » (ou avec l'année). */
export function formaterDate(iso: string | null | undefined, avecAnnee = false): string {
  if (!iso) return "";
  const [a, m, j] = iso.slice(0, 10).split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1, j));
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: avecAnnee ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(d);
}

/** « 2026-12-01 » → « décembre 2026 ». */
export function nomDuMois(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, 1)),
  );
}

/** Aujourd'hui à Dakar (UTC+0), au format AAAA-MM-JJ. */
export function aujourdhui(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Premier jour du mois courant, ou du mois passé en paramètre « AAAA-MM » s'il est valide. */
export function moisDepuisParam(param: string | string[] | undefined): string {
  const p = Array.isArray(param) ? param[0] : param;
  if (p && /^\d{4}-(0[1-9]|1[0-2])$/.test(p)) {
    const annee = Number(p.slice(0, 4));
    if (annee >= 2000 && annee <= 2100) return `${p}-01`;
  }
  return `${aujourdhui().slice(0, 7)}-01`;
}

/** Décale un mois « AAAA-MM-01 » de n mois. Renvoie « AAAA-MM ». */
export function decalerMois(mois: string, n: number): string {
  const [a, m] = mois.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** Lien WhatsApp : numéro sans espaces ni +, texte encodé. */
export function lienWhatsApp(telephone: string | null | undefined, texte: string): string {
  const numero = (telephone ?? "").replace(/\D/g, "");
  const base = numero ? `https://wa.me/${numero}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(texte)}`;
}

export function messageRelance(p: {
  prenom: string;
  mois: string;
  montant: number;
  bien: string;
  agence: string;
  /** Numéro WhatsApp de l'agence, s'il est renseigné dans « Paramètres ». */
  telephoneAgence?: string | null;
}): string {
  const contact = p.telephoneAgence
    ? `Merci de nous contacter au ${formaterTelephone(p.telephoneAgence).replace(/\u00a0/g, " ")}.`
    : "Merci de nous contacter.";
  return `Bonjour ${p.prenom}, votre loyer de ${nomDuMois(p.mois)} (${formaterMontant(p.montant)}) pour ${p.bien} n'est pas encore réglé. ${contact} ${p.agence}`;
}

/** Prénom = premier mot du nom complet. */
export function prenomDe(nomComplet: string | null | undefined): string {
  return (nomComplet ?? "").trim().split(/\s+/)[0] ?? "";
}

/** « +221771234567 » → « +221 77 123 45 67 » ; autres pays : groupes de 2 chiffres. */
export function formaterTelephone(tel: string | null | undefined): string {
  if (!tel) return "";
  // Sénégal : 2-3-2-2 (77 123 45 67). Espaces insécables : le numéro ne se coupe jamais.
  const sn = tel.match(/^\+221(\d{2})(\d{3})(\d{2})(\d{2})$/);
  if (sn) return ["+221", ...sn.slice(1)].join("\u00a0");
  // France : +33 6 12 34 56 78.
  const fr = tel.match(/^\+33(\d)(\d{8})$/);
  if (fr) return `+33\u00a0${fr[1]}\u00a0${fr[2].replace(/(\d{2})(?=\d)/g, "$1\u00a0")}`;
  const m = tel.match(/^\+(225|221|237|243|33|1)(\d+)$/);
  if (!m) return tel;
  // Espaces insécables : le numéro ne se coupe jamais en fin de ligne sur téléphone.
  const reste = m[2].replace(/(\d{2})(?=\d)/g, "$1\u00a0");
  return `+${m[1]}\u00a0${reste}`;
}

/** « 2026-12-15 » → « lundi 15 décembre 2026 ». */
export function formaterJourComplet(iso: string): string {
  const [a, m, j] = iso.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(a, m - 1, j)));
}

/** Nombre de jours entre deux dates « AAAA-MM-JJ » (b − a). */
export function joursEntre(a: string, b: string): number {
  const d = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((d(b) - d(a)) / 86_400_000);
}

const fmtDateHeure = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Dakar" });
const fmtHeure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dakar" });

/** Horodatage ISO → « 17 déc. 2026 » (heure de Dakar). */
export function formaterDateLongue(iso: string | null | undefined): string {
  if (!iso) return "";
  return fmtDateHeure.format(new Date(iso));
}

/** Horodatage ISO → « 17 déc. 2026 · 19:40 ». */
export function formaterDateHeure(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${fmtDateHeure.format(d)} · ${fmtHeure.format(d)}`;
}

/** « il y a 2 h », « il y a 3 j », « à l'instant ». Au-delà de 60 jours : la date. */
export function ilYA(iso: string | null | undefined, maintenant = Date.now()): string {
  if (!iso) return "";
  const s = Math.max(0, Math.round((maintenant - new Date(iso).getTime()) / 1000));
  if (s < 60) return "à l'instant";
  const min = Math.round(s / 60);
  if (min < 60) return `il y a ${min}\u00a0min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h}\u00a0h`;
  const j = Math.round(h / 24);
  if (j < 60) return `il y a ${j}\u00a0j`;
  return `le ${formaterDateLongue(iso)}`;
}

/** Jours restants (arrondis) avant un horodatage ; négatif s'il est passé. */
export function joursRestants(iso: string, maintenant = Date.now()): number {
  return Math.ceil((new Date(iso).getTime() - maintenant) / 86_400_000);
}

/** Instant présent (ms). Lu une fois par requête côté serveur. */
export function instant(): number {
  return Date.now();
}

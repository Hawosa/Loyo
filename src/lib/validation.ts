/** Petits outils de validation côté serveur, avec des messages en français. */

export type EtatFormulaire = {
  erreur?: string;
  champs?: Record<string, string>;
  ok?: string;
};

export class ErreurSaisie extends Error {}

export function texte(
  fd: FormData,
  nom: string,
  libelle: string,
  { min = 1, max = 120, requis = true }: { min?: number; max?: number; requis?: boolean } = {},
): string | null {
  const brut = fd.get(nom);
  const v = typeof brut === "string" ? brut.trim().replace(/\s+/g, " ") : "";
  if (!v) {
    if (requis) throw new ErreurSaisie(`${libelle} : ce champ est obligatoire.`);
    return null;
  }
  if (v.length < min) throw new ErreurSaisie(`${libelle} : au moins ${min} caractères.`);
  if (v.length > max) throw new ErreurSaisie(`${libelle} : ${max} caractères au maximum.`);
  return v;
}

/** Montant en FCFA : entier positif. Accepte « 150 000 » ou « 150000 ». */
export function montant(fd: FormData, nom: string, libelle: string): number {
  const brut = String(fd.get(nom) ?? "").replace(/[\s  .]/g, "");
  if (!/^\d+$/.test(brut)) throw new ErreurSaisie(`${libelle} : écris un nombre entier, sans centimes.`);
  const n = Number(brut);
  if (n <= 0) throw new ErreurSaisie(`${libelle} : le montant doit être supérieur à 0.`);
  if (n > 100_000_000) throw new ErreurSaisie(`${libelle} : montant trop élevé.`);
  return n;
}

export function entier(fd: FormData, nom: string, libelle: string, min: number, max: number): number {
  const n = Number(String(fd.get(nom) ?? "").trim());
  if (!Number.isInteger(n) || n < min || n > max)
    throw new ErreurSaisie(`${libelle} : choisis un nombre entre ${min} et ${max}.`);
  return n;
}

export function date(fd: FormData, nom: string, libelle: string): string {
  const v = String(fd.get(nom) ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))
    throw new ErreurSaisie(`${libelle} : date invalide.`);
  return v;
}

export function choix<T extends string>(fd: FormData, nom: string, libelle: string, valeurs: readonly T[]): T {
  const v = String(fd.get(nom) ?? "");
  if (!(valeurs as readonly string[]).includes(v)) throw new ErreurSaisie(`${libelle} : choix invalide.`);
  return v as T;
}

export function uuid(fd: FormData | string | null | undefined, nom = "id"): string {
  const v = typeof fd === "string" ? fd : fd ? String(fd.get(nom) ?? "") : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v))
    throw new ErreurSaisie("Élément introuvable.");
  return v;
}

/**
 * Téléphone au format international (+225...).
 * « 07 00 00 00 01 » (10 chiffres commençant par 0) devient +225 0700000001.
 * « 00 33 6 ... » devient +33 6 ...
 */
export function telephone(fd: FormData, nom: string, libelle: string, requis = true): string | null {
  const brut = String(fd.get(nom) ?? "").trim();
  if (!brut) {
    if (requis) throw new ErreurSaisie(`${libelle} : ce champ est obligatoire.`);
    return null;
  }
  let v = brut.replace(/[\s.\-()]/g, "");
  if (v.startsWith("00")) v = `+${v.slice(2)}`;
  if (/^0\d{9}$/.test(v)) v = `+225${v}`;
  if (!/^\+[1-9]\d{7,14}$/.test(v))
    throw new ErreurSaisie(`${libelle} : écris le numéro avec l'indicatif, par exemple +225 07 00 00 00 01.`);
  return v;
}

export function email(fd: FormData, nom: string, libelle: string, requis = true): string | null {
  const v = String(fd.get(nom) ?? "").trim().toLowerCase();
  if (!v) {
    if (requis) throw new ErreurSaisie(`${libelle} : ce champ est obligatoire.`);
    return null;
  }
  if (v.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))
    throw new ErreurSaisie(`${libelle} : adresse e-mail invalide.`);
  return v;
}

/** Traduit les erreurs Postgres courantes en messages utiles. */
export function messageErreurBase(code: string | undefined, defaut: string): string {
  switch (code) {
    case "23505":
      return "Cet élément existe déjà.";
    case "23503":
      return "Impossible : cet élément est encore lié à d'autres données.";
    case "23514":
      return "Une valeur ne respecte pas le format attendu.";
    case "42501":
      return "Action non autorisée.";
    default:
      return defaut;
  }
}

export function enErreur(e: unknown): EtatFormulaire {
  if (e instanceof ErreurSaisie) return { erreur: e.message };
  throw e;
}

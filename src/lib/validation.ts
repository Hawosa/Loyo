import type { EtatAction } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class Erreurs {
  champs: Record<string, string> = {};
  ajouter(champ: string, message: string) {
    if (!this.champs[champ]) this.champs[champ] = message;
  }
  get vide() {
    return Object.keys(this.champs).length === 0;
  }
  etat(message = "Corrige les champs en rouge."): EtatAction {
    return { ok: false, message, erreurs: this.champs };
  }
}

function brut(fd: FormData, nom: string): string {
  const v = fd.get(nom);
  return typeof v === "string" ? v.trim() : "";
}

export function texte(
  fd: FormData,
  nom: string,
  e: Erreurs,
  o: { requis?: boolean; min?: number; max: number; libelle: string },
): string | null {
  const v = brut(fd, nom).replace(/\s+/g, " ");
  if (!v) {
    if (o.requis) e.ajouter(nom, `${o.libelle} est obligatoire.`);
    return null;
  }
  if (o.min && v.length < o.min) e.ajouter(nom, `${o.libelle} : ${o.min} caractères minimum.`);
  if (v.length > o.max) e.ajouter(nom, `${o.libelle} : ${o.max} caractères maximum.`);
  return v;
}

/**
 * Téléphone au format international « +221771234567 ».
 * Accepte « 77 123 45 67 » (Sénégal par défaut : 9 chiffres commençant par 7 ou 3),
 * « 00221… », « 221 77… » ou un numéro étranger commençant par « + » (« +33 6… »).
 */
export function telephone(
  fd: FormData,
  nom: string,
  e: Erreurs,
  o: { requis?: boolean; libelle?: string } = {},
): string | null {
  const v = brut(fd, nom);
  if (!v) {
    if (o.requis) e.ajouter(nom, `${o.libelle ?? "Le téléphone"} est obligatoire.`);
    return null;
  }
  let n = v.replace(/[\s.\-()]/g, "");
  if (n.startsWith("00")) n = `+${n.slice(2)}`;
  if (!n.startsWith("+")) {
    if (/^[37]\d{8}$/.test(n)) n = `+221${n}`;
    else n = `+${n}`;
  }
  if (!/^\+[1-9]\d{7,14}$/.test(n)) {
    e.ajouter(nom, "Numéro invalide. Exemple : 77 123 45 67 (Sénégal) ou +33 6 12 34 56 78.");
    return null;
  }
  return n;
}

export function email(fd: FormData, nom: string, e: Erreurs): string | null {
  const v = brut(fd, nom).toLowerCase();
  if (!v) return null;
  if (v.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {
    e.ajouter(nom, "Adresse e-mail invalide.");
    return null;
  }
  return v;
}

export function montant(
  fd: FormData,
  nom: string,
  e: Erreurs,
  o: { libelle: string; max?: number },
): number | null {
  const v = brut(fd, nom).replace(/[\s .]/g, "").replace(/fcfa$/i, "");
  if (!v) {
    e.ajouter(nom, `${o.libelle} est obligatoire.`);
    return null;
  }
  if (!/^\d+$/.test(v)) {
    e.ajouter(nom, `${o.libelle} : un nombre entier en FCFA, sans centimes.`);
    return null;
  }
  const n = Number(v);
  if (n <= 0) e.ajouter(nom, `${o.libelle} doit être supérieur à 0.`);
  else if (n > (o.max ?? 100_000_000)) e.ajouter(nom, `${o.libelle} est trop élevé.`);
  return n;
}

export function entier(
  fd: FormData,
  nom: string,
  e: Erreurs,
  o: { libelle: string; min: number; max: number },
): number | null {
  const v = brut(fd, nom);
  if (!/^\d+$/.test(v)) {
    e.ajouter(nom, `${o.libelle} : entre ${o.min} et ${o.max}.`);
    return null;
  }
  const n = Number(v);
  if (n < o.min || n > o.max) e.ajouter(nom, `${o.libelle} : entre ${o.min} et ${o.max}.`);
  return n;
}

export function date(fd: FormData, nom: string, e: Erreurs, o: { libelle: string; requis?: boolean }): string | null {
  const v = brut(fd, nom);
  if (!v) {
    if (o.requis) e.ajouter(nom, `${o.libelle} est obligatoire.`);
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) {
    e.ajouter(nom, `${o.libelle} : date invalide.`);
    return null;
  }
  const annee = Number(v.slice(0, 4));
  if (annee < 2000 || annee > 2100) e.ajouter(nom, `${o.libelle} : date invalide.`);
  return v;
}

export function choix<T extends string>(
  fd: FormData,
  nom: string,
  valeurs: readonly T[],
  e: Erreurs,
  libelle: string,
): T | null {
  const v = brut(fd, nom);
  if (!(valeurs as readonly string[]).includes(v)) {
    e.ajouter(nom, `Choisis ${libelle}.`);
    return null;
  }
  return v as T;
}

export function identifiant(fd: FormData, nom: string, e: Erreurs, libelle = "Élément"): string | null {
  const v = brut(fd, nom);
  if (!UUID.test(v)) {
    e.ajouter(nom, `${libelle} introuvable.`);
    return null;
  }
  return v;
}

export function estUuid(v: string): boolean {
  return UUID.test(v);
}

/** Traduit une erreur Postgres en message utile. */
export function messageErreurBase(code: string | undefined, defaut = "Une erreur est survenue. Réessaie."): string {
  switch (code) {
    case "23505":
      return "Cet enregistrement existe déjà.";
    case "23503":
      return "Impossible : cet élément est lié à d'autres données.";
    case "23514":
      return "Une valeur ne respecte pas le format attendu.";
    case "42501":
      return "Action non autorisée.";
    default:
      return defaut;
  }
}

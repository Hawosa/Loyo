import { formaterMontant, formaterMois } from "./format";

/** Lien wa.me : numéro sans espaces ni +, texte encodé. */
export function lienWhatsApp(telephone: string | null | undefined, texte: string): string {
  const numero = (telephone ?? "").replace(/\D/g, "");
  const base = numero ? `https://wa.me/${numero}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(texte)}`;
}

export function messageRelance(args: {
  locataire: string;
  mois: string;
  montant: number;
  bien: string;
  agence: string;
}): string {
  const prenom = args.locataire.trim().split(/\s+/)[0] ?? args.locataire;
  return `Bonjour ${prenom}, votre loyer de ${formaterMois(args.mois)} (${formaterMontant(args.montant)}) pour ${args.bien} n'est pas encore réglé. Merci de nous contacter. ${args.agence}`;
}

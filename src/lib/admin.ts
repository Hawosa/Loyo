import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import type { Database } from "@/lib/database.types";

type F = Database["public"]["Functions"];
export type CompteAdmin = F["admin_utilisateurs"]["Returns"][number];
export type PaiementAdmin = F["admin_paiements"]["Returns"][number];
export type LigneJournal = F["admin_journal"]["Returns"][number];
export type Plan = Database["public"]["Tables"]["plans"]["Row"];

/**
 * Porte de l'espace admin, côté serveur.
 * Connecté (sinon /connexion) ET présent dans public.admins (sinon 404, pour ne pas révéler /admin).
 * Les fonctions SQL admin_* revérifient est_admin() de leur côté.
 */
export async function exigerAdmin() {
  const { supabase, utilisateur } = await exigerUtilisateur();
  const { data: estAdmin, error } = await supabase.rpc("est_admin");
  if (error || estAdmin !== true) notFound();
  return { supabase, utilisateur };
}

/** Même vérification pour les Server Actions : renvoie null au lieu d'une page 404. */
export async function verifierAdmin() {
  const { supabase, utilisateur } = await exigerUtilisateur();
  const { data: estAdmin, error } = await supabase.rpc("est_admin");
  if (error || estAdmin !== true) return null;
  return { supabase, utilisateur };
}

/** Erreur lisible si une lecture échoue (affichée par error.tsx). */
function echec(quoi: string): never {
  throw new Error(`Impossible de lire ${quoi}. Rechargez la page ; si cela continue, vérifiez la base Supabase.`);
}

export async function lireComptes(): Promise<CompteAdmin[]> {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.rpc("admin_utilisateurs");
  if (error) echec("les comptes");
  // Les comptes admin gèrent l'application : ce ne sont pas des agences clientes,
  // ils n'entrent ni dans la liste des clients ni dans les chiffres.
  return (data ?? []).filter((c) => !c.est_admin);
}

export async function lirePaiements(): Promise<PaiementAdmin[]> {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.rpc("admin_paiements");
  if (error) echec("les paiements");
  return data ?? [];
}

export async function lireJournal(): Promise<LigneJournal[]> {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.rpc("admin_journal");
  if (error) echec("le journal");
  return data ?? [];
}

export async function lirePlans(): Promise<Plan[]> {
  const { supabase } = await exigerAdmin();
  const { data, error } = await supabase.from("plans").select("*").eq("actif", true).order("prix_mensuel", { nullsFirst: false });
  if (error) echec("les plans");
  return data ?? [];
}

/**
 * Titre d'onglet d'une page admin. La vérification passe AVANT le titre :
 * un non-admin reçoit le titre de la page 404, rien ne trahit l'existence de /admin.
 */
export function titreAdmin(titre: string) {
  return async function generateMetadata(): Promise<Metadata> {
    await exigerAdmin();
    return { title: { absolute: `${titre} · Admin` }, robots: { index: false, follow: false } };
  };
}

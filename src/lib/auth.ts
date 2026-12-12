import "server-only";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";

/**
 * Vérifie la session auprès de Supabase et renvoie l'utilisateur et un client.
 * À appeler en tête de chaque page protégée et de chaque Server Action.
 */
export async function exigerUtilisateur() {
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/connexion");
  return { supabase, utilisateur: data.user };
}

/** Profil de l'agence (nom, plan). */
export async function lireProfil() {
  const { supabase, utilisateur } = await exigerUtilisateur();
  const { data } = await supabase
    .from("profils")
    .select("nom_agence, plan")
    .eq("user_id", utilisateur.id)
    .maybeSingle();
  return {
    supabase,
    utilisateur,
    nomAgence: data?.nom_agence ?? "Mon agence",
    plan: data?.plan ?? "gratuit",
  };
}

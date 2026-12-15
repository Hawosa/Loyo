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

/** Profil de l'agence (nom, plan, numéro WhatsApp). */
export async function lireProfil() {
  const { supabase, utilisateur } = await exigerUtilisateur();
  const { data } = await supabase
    .from("profils")
    .select("*")
    .eq("user_id", utilisateur.id)
    .maybeSingle();
  return {
    supabase,
    utilisateur,
    nomAgence: data?.nom_agence ?? "Mon agence",
    plan: data?.plan ?? "gratuit",
    nomAgenceSaisi: data?.nom_agence ?? null,
    // Numéro WhatsApp de l'agence (« +221771234567 »), ou null s'il n'est pas encore saisi.
    whatsappAgence: data?.whatsapp_agence ?? null,
  };
}

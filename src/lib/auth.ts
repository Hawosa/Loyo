import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";

/**
 * À appeler en tête de CHAQUE page protégée et de CHAQUE Server Action.
 * Vérifie la session auprès de Supabase et renvoie le client, l'utilisateur et son agence.
 * Sans session valide : redirection vers /connexion.
 */
export const exigerUtilisateur = cache(async () => {
  const supabase = await creerClientServeur();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/connexion");

  const { data: agence } = await supabase
    .from("agences")
    .select("nom, plan")
    .eq("user_id", data.user.id)
    .maybeSingle();

  return {
    supabase,
    utilisateur: data.user,
    agence: agence ?? { nom: "Mon agence", plan: "gratuit" },
  };
});

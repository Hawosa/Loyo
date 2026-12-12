"use server";

import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/server";
import { urlSite } from "@/lib/url";
import { email, enErreur, ErreurSaisie, texte, type EtatFormulaire } from "@/lib/validation";

export async function seConnecter(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  try {
    const adresse = email(fd, "email", "E-mail")!;
    const motDePasse = String(fd.get("mot_de_passe") ?? "");
    if (!motDePasse) throw new ErreurSaisie("Mot de passe : ce champ est obligatoire.");

    const supabase = await creerClientServeur();
    const { error } = await supabase.auth.signInWithPassword({ email: adresse, password: motDePasse });
    if (error) {
      if (error.code === "email_not_confirmed")
        return { erreur: "Confirme d'abord ton adresse e-mail : clique sur le lien reçu." };
      return { erreur: "E-mail ou mot de passe incorrect." };
    }
  } catch (e) {
    return enErreur(e);
  }
  redirect("/tableau-de-bord");
}

export async function sInscrire(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  let sessionOuverte = false;
  try {
    const nomAgence = texte(fd, "nom_agence", "Nom de l'agence", { min: 2, max: 80 })!;
    const adresse = email(fd, "email", "E-mail")!;
    const motDePasse = String(fd.get("mot_de_passe") ?? "");
    if (motDePasse.length < 8) throw new ErreurSaisie("Mot de passe : au moins 8 caractères.");
    if (motDePasse.length > 72) throw new ErreurSaisie("Mot de passe : 72 caractères au maximum.");

    const supabase = await creerClientServeur();
    const { data, error } = await supabase.auth.signUp({
      email: adresse,
      password: motDePasse,
      options: {
        data: { nom_agence: nomAgence },
        emailRedirectTo: `${await urlSite()}/auth/confirmer`,
      },
    });
    if (error) {
      if (error.code === "weak_password") return { erreur: "Mot de passe trop faible : choisis-en un plus long." };
      if (error.code === "over_email_send_rate_limit")
        return { erreur: "Trop d'inscriptions en peu de temps. Réessaie dans une heure." };
      return { erreur: "Inscription impossible pour le moment. Vérifie ton adresse et réessaie." };
    }
    sessionOuverte = Boolean(data.session);
  } catch (e) {
    return enErreur(e);
  }
  if (sessionOuverte) redirect("/tableau-de-bord");
  return {
    ok: "Compte créé. Ouvre l'e-mail que nous venons d'envoyer et clique sur le lien pour confirmer ton adresse.",
  };
}

export async function seDeconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/connexion");
}

"use server";

import { origineSite as origine } from "@/lib/origine";
import { exigerUtilisateur } from "@/lib/auth";
import { redirect } from "next/navigation";
import { creerClientServeur } from "@/lib/supabase/serveur";
import { Erreurs, texte } from "@/lib/validation";
import type { EtatAction } from "@/lib/types";

function lireEmail(fd: FormData, e: Erreurs) {
  const v = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!v || v.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {
    e.ajouter("email", "Saisis une adresse e-mail valide.");
    return null;
  }
  return v;
}


export async function inscrire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const e = new Erreurs();
  const nomAgence = texte(fd, "nom_agence", e, { requis: true, min: 2, max: 120, libelle: "Le nom de l'agence" });
  const email = lireEmail(fd, e);
  const motDePasse = String(fd.get("mot_de_passe") ?? "");
  if (motDePasse.length < 8) e.ajouter("mot_de_passe", "8 caractères minimum.");
  if (motDePasse.length > 72) e.ajouter("mot_de_passe", "72 caractères maximum.");
  if (!e.vide || !email || !nomAgence) return e.etat();

  const supabase = await creerClientServeur();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: motDePasse,
    options: {
      data: { nom_agence: nomAgence },
      emailRedirectTo: `${await origine()}/auth/callback`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { ok: false, message: "Un compte existe déjà avec cette adresse. Connecte-toi." };
    }
    if (error.code === "weak_password") {
      return { ok: false, erreurs: { mot_de_passe: "Mot de passe trop faible. Mélange lettres et chiffres." } };
    }
    if (error.status === 429) {
      return { ok: false, message: "Trop de tentatives. Réessaie dans quelques minutes." };
    }
    return { ok: false, message: "L'inscription n'a pas abouti. Réessaie." };
  }

  if (data.session) redirect("/tableau-de-bord");
  return {
    ok: true,
    message: "Compte créé. Ouvre l'e-mail de confirmation que nous venons d'envoyer, puis connecte-toi.",
  };
}

export async function connecter(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const e = new Erreurs();
  const email = lireEmail(fd, e);
  const motDePasse = String(fd.get("mot_de_passe") ?? "");
  if (!motDePasse) e.ajouter("mot_de_passe", "Saisis ton mot de passe.");
  if (!e.vide || !email) return e.etat("Vérifie les champs.");

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { ok: false, message: "Confirme d'abord ton adresse grâce à l'e-mail reçu." };
    }
    return { ok: false, message: "E-mail ou mot de passe incorrect." };
  }
  // L'admin de l'application arrive directement sur son espace /admin.
  const { data: estAdmin } = await supabase.rpc("est_admin");
  redirect(estAdmin === true ? "/admin" : "/tableau-de-bord");
}

export async function deconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/");
}

/**
 * Mot de passe oublié : Supabase envoie un lien de réinitialisation.
 * Réponse identique que le compte existe ou non (on ne révèle pas qui est inscrit).
 */
export async function demanderNouveauMotDePasse(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const e = new Erreurs();
  const email = lireEmail(fd, e);
  if (!e.vide || !email) return { ok: false, erreurs: { email: "Saisissez une adresse e-mail valide." } };

  const supabase = await creerClientServeur();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origine()}/auth/callback?suivant=/nouveau-mot-de-passe`,
  });
  if (error?.status === 429) {
    return { ok: false, message: "Trop de demandes. Réessayez dans quelques minutes." };
  }
  return {
    ok: true,
    message:
      "Si un compte existe avec cette adresse, un e-mail vient de vous être envoyé. Ouvrez le lien qu'il contient (pensez à regarder dans les courriers indésirables).",
  };
}

/** Enregistre le nouveau mot de passe (session ouverte par le lien reçu par e-mail). */
export async function changerMotDePasse(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const motDePasse = String(fd.get("mot_de_passe") ?? "");
  const confirmation = String(fd.get("confirmation") ?? "");
  const e = new Erreurs();
  if (motDePasse.length < 8) e.ajouter("mot_de_passe", "8 caractères minimum.");
  if (motDePasse.length > 72) e.ajouter("mot_de_passe", "72 caractères maximum.");
  if (confirmation !== motDePasse) e.ajouter("confirmation", "Les deux mots de passe ne sont pas identiques.");
  if (!e.vide) return e.etat("Vérifiez les champs en rouge.");

  const { error } = await supabase.auth.updateUser({ password: motDePasse });
  if (error) {
    if (error.code === "weak_password") {
      return { ok: false, erreurs: { mot_de_passe: "Mot de passe trop faible ou déjà divulgué. Choisissez-en un autre." } };
    }
    if (error.code === "same_password") {
      return { ok: false, erreurs: { mot_de_passe: "Choisissez un mot de passe différent de l'ancien." } };
    }
    return { ok: false, message: "Le mot de passe n'a pas pu être changé. Redemandez un lien et réessayez." };
  }
  const { data: estAdmin } = await supabase.rpc("est_admin");
  redirect(estAdmin === true ? "/admin" : "/tableau-de-bord");
}

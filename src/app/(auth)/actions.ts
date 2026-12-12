"use server";

import { origineSite as origine } from "@/lib/origine";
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
  redirect("/tableau-de-bord");
}

export async function deconnecter() {
  const supabase = await creerClientServeur();
  await supabase.auth.signOut();
  redirect("/");
}

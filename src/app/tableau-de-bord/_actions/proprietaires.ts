"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import type { EtatAction } from "@/lib/types";
import { email, Erreurs, identifiant, messageErreurBase, telephone, texte } from "@/lib/validation";

function lire(fd: FormData, e: Erreurs) {
  return {
    nom_complet: texte(fd, "nom_complet", e, { requis: true, min: 2, max: 120, libelle: "Le nom" }) ?? "",
    telephone: telephone(fd, "telephone", e),
    email: email(fd, "email", e),
    pays: texte(fd, "pays", e, { min: 2, max: 60, libelle: "Le pays" }),
  };
}

export async function creerProprietaire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const valeurs = lire(fd, e);
  if (!e.vide) return e.etat();
  const { error } = await supabase.from("proprietaires").insert(valeurs);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: `${valeurs.nom_complet} est ajouté.` };
}

export async function modifierProprietaire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Propriétaire");
  const valeurs = lire(fd, e);
  if (!e.vide || !id) return e.etat();
  const { error, count } = await supabase.from("proprietaires").update(valeurs, { count: "exact" }).eq("id", id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  if (!count) return { ok: false, message: "Propriétaire introuvable." };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Modifications enregistrées." };
}

export async function supprimerProprietaire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Propriétaire");
  if (!id) return e.etat();
  const { count: nbBiens } = await supabase
    .from("biens")
    .select("id", { count: "exact", head: true })
    .eq("proprietaire_id", id);
  if (nbBiens) {
    return {
      ok: false,
      message: `Impossible : ce propriétaire a encore ${nbBiens} bien${nbBiens > 1 ? "s" : ""}. Supprime ou réattribue d'abord ses biens.`,
    };
  }
  const { error } = await supabase.from("proprietaires").delete().eq("id", id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  revalidatePath("/tableau-de-bord", "layout");
  redirect("/tableau-de-bord/proprietaires");
}

/** Nouveau jeton : l'ancien lien du rapport cesse immédiatement de fonctionner. */
export async function regenererLien(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Propriétaire");
  if (!id) return e.etat();
  const jeton = randomBytes(32).toString("hex");
  const { error, count } = await supabase
    .from("proprietaires")
    .update({ jeton_rapport: jeton }, { count: "exact" })
    .eq("id", id);
  if (error || !count) return { ok: false, message: "Le lien n'a pas pu être régénéré." };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Nouveau lien créé. L'ancien ne fonctionne plus." };
}

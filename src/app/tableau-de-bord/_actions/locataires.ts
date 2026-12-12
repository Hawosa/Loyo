"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import type { EtatAction } from "@/lib/types";
import { Erreurs, identifiant, messageErreurBase, telephone, texte } from "@/lib/validation";

function lire(fd: FormData, e: Erreurs) {
  return {
    nom_complet: texte(fd, "nom_complet", e, { requis: true, min: 2, max: 120, libelle: "Le nom" }) ?? "",
    telephone: telephone(fd, "telephone", e, { requis: true }) ?? "",
  };
}

export async function creerLocataire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const valeurs = lire(fd, e);
  if (!e.vide) return e.etat();
  const { error } = await supabase.from("locataires").insert(valeurs);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: `${valeurs.nom_complet} est ajouté.` };
}

export async function modifierLocataire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Locataire");
  const valeurs = lire(fd, e);
  if (!e.vide || !id) return e.etat();
  const { error, count } = await supabase.from("locataires").update(valeurs, { count: "exact" }).eq("id", id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  if (!count) return { ok: false, message: "Locataire introuvable." };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Modifications enregistrées." };
}

export async function supprimerLocataire(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Locataire");
  if (!id) return e.etat();
  const { count } = await supabase
    .from("baux")
    .select("id", { count: "exact", head: true })
    .eq("locataire_id", id);
  if (count) {
    return {
      ok: false,
      message: "Impossible : ce locataire a un historique de baux. On le garde pour ne pas perdre les paiements.",
    };
  }
  const { error } = await supabase.from("locataires").delete().eq("id", id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  revalidatePath("/tableau-de-bord", "layout");
  redirect("/tableau-de-bord/locataires");
}

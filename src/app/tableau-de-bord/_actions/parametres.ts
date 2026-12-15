"use server";

import { revalidatePath } from "next/cache";
import { exigerUtilisateur } from "@/lib/auth";
import type { EtatAction } from "@/lib/types";
import { Erreurs, messageErreurBase, telephone, texte } from "@/lib/validation";

/** Enregistre le nom de l'agence et son numéro WhatsApp. Le plan ne change jamais ici. */
export async function enregistrerParametres(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase, utilisateur } = await exigerUtilisateur();
  const e = new Erreurs();
  const nom_agence = texte(fd, "nom_agence", e, { requis: true, min: 2, max: 120, libelle: "Le nom de l'agence" });
  const whatsapp_agence = telephone(fd, "whatsapp_agence", e, { libelle: "Le numéro WhatsApp" });
  if (!e.vide) return e.etat("Corrigez les champs en rouge.");

  const { error, count } = await supabase
    .from("profils")
    .update({ nom_agence, whatsapp_agence }, { count: "exact" })
    .eq("user_id", utilisateur.id);
  if (error) return { ok: false, message: messageErreurBase(error.code, "Une erreur est survenue. Réessayez.") };
  if (!count) return { ok: false, message: "Profil de l'agence introuvable." };
  revalidatePath("/tableau-de-bord", "layout");
  return {
    ok: true,
    message: whatsapp_agence
      ? "C'est enregistré. Votre numéro apparaît maintenant dans les relances et sur le rapport des propriétaires."
      : "C'est enregistré.",
  };
}

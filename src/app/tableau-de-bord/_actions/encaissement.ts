"use server";

import { revalidatePath } from "next/cache";
import { exigerUtilisateur } from "@/lib/auth";
import { aujourdhui } from "@/lib/format";
import { MOYENS, type EtatAction } from "@/lib/types";
import { choix, date, Erreurs, identifiant, messageErreurBase, montant, texte } from "@/lib/validation";

export async function encaisser(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const echeanceId = identifiant(fd, "echeance_id", e, "Échéance");
  const valeur = montant(fd, "montant", e, { libelle: "Le montant" });
  const payeLe = date(fd, "paye_le", e, { libelle: "La date", requis: true });
  const moyen = choix(fd, "moyen", MOYENS, e, "un moyen de paiement");
  const note = texte(fd, "note", e, { max: 500, libelle: "La note" });
  if (payeLe && payeLe > aujourdhui()) e.ajouter("paye_le", "La date ne peut pas être dans le futur.");
  if (!e.vide || !echeanceId || !valeur || !payeLe || !moyen) return e.etat();

  // La RLS garantit que l'échéance appartient à l'agence connectée.
  const { data: ech } = await supabase
    .from("vue_echeances")
    .select("id, reste_du")
    .eq("id", echeanceId)
    .maybeSingle();
  if (!ech) return { ok: false, message: "Échéance introuvable." };
  if ((ech.reste_du ?? 0) <= 0) return { ok: false, message: "Ce loyer est déjà entièrement payé." };
  if (valeur > (ech.reste_du ?? 0)) {
    return { ok: false, erreurs: { montant: "Le montant dépasse le reste dû." } };
  }

  const { error } = await supabase
    .from("paiements_loyer")
    .insert({ echeance_id: echeanceId, montant: valeur, paye_le: payeLe, moyen, note });
  if (error) return { ok: false, message: messageErreurBase(error.code) };

  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Paiement enregistré." };
}

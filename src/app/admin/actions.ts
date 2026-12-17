"use server";

import { revalidatePath } from "next/cache";
import { verifierAdmin } from "@/lib/admin";
import type { EtatAction } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REFUS: EtatAction = { ok: false, message: "Action refusée : ce compte n'est pas administrateur." };

function lireCompte(fd: FormData) {
  const id = String(fd.get("user_id") ?? "");
  return UUID.test(id) ? id : null;
}

function lireMotif(fd: FormData) {
  const m = String(fd.get("motif") ?? "").trim();
  return m ? m.slice(0, 200) : undefined;
}

/** Traduit une erreur de la base en phrase utile. */
function message(error: { code?: string; message?: string }): EtatAction {
  if (error.code === "23505") return { ok: false, message: "Cette référence de paiement a déjà été enregistrée. Vérifiez-la." };
  if (error.code === "42501") return REFUS;
  if (error.code === "22023" && error.message) return { ok: false, message: error.message };
  return { ok: false, message: "L'action n'a pas abouti. Réessayez dans un instant." };
}

function rafraichir() {
  revalidatePath("/admin", "layout");
}

export async function activer(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const admin = await verifierAdmin();
  if (!admin) return REFUS;
  const id = lireCompte(fd);
  const reference = String(fd.get("reference") ?? "").trim();
  const plan = String(fd.get("plan_id") ?? "agence");
  if (!id) return { ok: false, message: "Compte inconnu." };
  if (reference.length < 2 || reference.length > 80) {
    return { ok: false, erreurs: { reference: "Saisissez la référence du paiement (2 à 80 caractères)." } };
  }
  if (!/^[a-z_]{2,30}$/.test(plan)) return { ok: false, message: "Plan inconnu." };
  const { error } = await admin.supabase.rpc("admin_activer", { p_user_id: id, p_reference: reference, p_plan_id: plan });
  if (error) return message(error);
  rafraichir();
  return { ok: true, message: "Abonnement activé pour 30 jours. Le paiement est noté." };
}

export async function prolonger(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const admin = await verifierAdmin();
  if (!admin) return REFUS;
  const id = lireCompte(fd);
  if (!id) return { ok: false, message: "Compte inconnu." };
  const { error } = await admin.supabase.rpc("admin_prolonger", { p_user_id: id, p_motif: lireMotif(fd) });
  if (error) return message(error);
  rafraichir();
  return { ok: true, message: "Abonnement prolongé de 30 jours." };
}

export async function changerPlan(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const admin = await verifierAdmin();
  if (!admin) return REFUS;
  const id = lireCompte(fd);
  const plan = String(fd.get("plan_id") ?? "");
  if (!id) return { ok: false, message: "Compte inconnu." };
  if (!/^[a-z_]{2,30}$/.test(plan)) return { ok: false, erreurs: { plan_id: "Choisissez un plan." } };
  const { error } = await admin.supabase.rpc("admin_changer_plan", { p_user_id: id, p_plan_id: plan });
  if (error) return message(error);
  rafraichir();
  return { ok: true, message: "Plan modifié." };
}

export async function suspendre(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const admin = await verifierAdmin();
  if (!admin) return REFUS;
  const id = lireCompte(fd);
  if (!id) return { ok: false, message: "Compte inconnu." };
  const { error } = await admin.supabase.rpc("admin_suspendre", { p_user_id: id, p_motif: lireMotif(fd) });
  if (error) return message(error);
  rafraichir();
  return { ok: true, message: "Abonnement suspendu." };
}

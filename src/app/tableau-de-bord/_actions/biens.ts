"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import { planDe } from "@/config/site";
import { VILLE_PAR_DEFAUT } from "@/config/villes";
import { TYPES_BIEN, type EtatAction } from "@/lib/types";
import { aujourdhui } from "@/lib/format";
import { SEAU_PHOTOS } from "@/lib/photos";
import {
  choix,
  date,
  entier,
  Erreurs,
  identifiant,
  messageErreurBase,
  montant,
  telephone,
  texte,
} from "@/lib/validation";

function lire(fd: FormData, e: Erreurs) {
  return {
    nom: texte(fd, "nom", e, { requis: true, min: 2, max: 120, libelle: "Le nom du bien" }) ?? "",
    proprietaire_id: identifiant(fd, "proprietaire_id", e, "Propriétaire") ?? "",
    type: choix(fd, "type", TYPES_BIEN, e, "un type de bien") ?? "appartement",
    quartier: texte(fd, "quartier", e, { max: 80, libelle: "Le quartier" }),
    adresse: texte(fd, "adresse", e, { max: 200, libelle: "L'adresse" }),
    ville: texte(fd, "ville", e, { min: 2, max: 80, libelle: "La ville" }) ?? VILLE_PAR_DEFAUT,
  };
}

export async function creerBien(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase, utilisateur } = await exigerUtilisateur();
  const e = new Erreurs();
  const valeurs = lire(fd, e);
  if (!e.vide) return e.etat();

  // Limite du plan, vérifiée côté serveur.
  const [{ data: profil }, { count }] = await Promise.all([
    supabase.from("profils").select("plan").eq("user_id", utilisateur.id).maybeSingle(),
    supabase.from("biens").select("id", { count: "exact", head: true }),
  ]);
  const plan = planDe(profil?.plan);
  if ((count ?? 0) >= plan.limiteBiens) {
    return {
      ok: false,
      message: `Ton plan ${plan.nom} est limité à ${plan.limiteBiens} biens. Passe au plan supérieur pour en ajouter.`,
    };
  }

  const { data, error } = await supabase.from("biens").insert(valeurs).select("id").single();
  if (error) {
    if (error.code === "23503") return { ok: false, erreurs: { proprietaire_id: "Choisis un propriétaire de ton agence." } };
    return { ok: false, message: messageErreurBase(error.code) };
  }
  revalidatePath("/tableau-de-bord", "layout");
  redirect(`/tableau-de-bord/biens/${data.id}`);
}

export async function modifierBien(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Bien");
  const valeurs = lire(fd, e);
  if (!e.vide || !id) return e.etat();
  const { error, count } = await supabase.from("biens").update(valeurs, { count: "exact" }).eq("id", id);
  if (error) {
    if (error.code === "23503") return { ok: false, erreurs: { proprietaire_id: "Choisis un propriétaire de ton agence." } };
    return { ok: false, message: messageErreurBase(error.code) };
  }
  if (!count) return { ok: false, message: "Bien introuvable." };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Modifications enregistrées." };
}

export async function supprimerBien(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const id = identifiant(fd, "id", e, "Bien");
  if (!id) return e.etat();
  const { count } = await supabase
    .from("baux")
    .select("id", { count: "exact", head: true })
    .eq("bien_id", id)
    .is("fin", null);
  if (count) {
    return { ok: false, message: "Impossible : ce bien a un bail en cours. Termine d'abord le bail." };
  }
  // Les fichiers photos s'effacent AVANT le bien : les règles du stockage
  // vérifient que le bien existe encore. Les fiches photos partent avec le bien.
  const { data: photos } = await supabase.from("photos_biens").select("chemin").eq("bien_id", id);
  if (photos?.length) await supabase.storage.from(SEAU_PHOTOS).remove(photos.map((p) => p.chemin));
  const { error } = await supabase.from("biens").delete().eq("id", id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  revalidatePath("/tableau-de-bord", "layout");
  redirect("/tableau-de-bord/biens");
}

export async function mettreEnLocation(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const bienId = identifiant(fd, "bien_id", e, "Bien");
  const choixLocataire = String(fd.get("locataire_id") ?? "");
  const nouveau = choixLocataire === "nouveau";
  let locataireId: string | null = null;
  let nouveauLocataire: { nom_complet: string; telephone: string } | null = null;

  if (nouveau) {
    const nom = texte(fd, "nouveau_nom", e, { requis: true, min: 2, max: 120, libelle: "Le nom du locataire" });
    const tel = telephone(fd, "nouveau_telephone", e, { requis: true });
    if (nom && tel) nouveauLocataire = { nom_complet: nom, telephone: tel };
  } else {
    locataireId = identifiant(fd, "locataire_id", e, "Locataire");
    if (!locataireId) e.champs.locataire_id = "Choisis un locataire ou crée-en un.";
  }
  const loyer = montant(fd, "loyer_mensuel", e, { libelle: "Le loyer" });
  const jour = entier(fd, "jour_echeance", e, { libelle: "Le jour d'échéance", min: 1, max: 28 });
  const debut = date(fd, "debut", e, { libelle: "La date de début", requis: true });
  if (!e.vide || !bienId || !loyer || !jour || !debut) return e.etat();

  const { count: actif } = await supabase
    .from("baux")
    .select("id", { count: "exact", head: true })
    .eq("bien_id", bienId)
    .is("fin", null);
  if (actif) return { ok: false, message: "Ce bien a déjà un bail en cours." };

  if (nouveauLocataire) {
    const { data, error } = await supabase.from("locataires").insert(nouveauLocataire).select("id").single();
    if (error) return { ok: false, message: messageErreurBase(error.code) };
    locataireId = data.id;
  }

  const { error } = await supabase.from("baux").insert({
    bien_id: bienId,
    locataire_id: locataireId!,
    loyer_mensuel: loyer,
    jour_echeance: jour,
    debut,
  });
  if (error) {
    if (nouveauLocataire && locataireId) await supabase.from("locataires").delete().eq("id", locataireId);
    if (error.code === "23505") return { ok: false, message: "Ce bien a déjà un bail en cours." };
    return { ok: false, message: messageErreurBase(error.code) };
  }
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Bail créé. Les échéances apparaîtront dans « Ce mois-ci »." };
}

export async function terminerBail(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const bailId = identifiant(fd, "bail_id", e, "Bail");
  const fin = date(fd, "fin", e, { libelle: "La date de fin", requis: true }) ?? aujourdhui();
  if (!e.vide || !bailId) return e.etat();

  const { data: bail } = await supabase.from("baux").select("debut").eq("id", bailId).is("fin", null).maybeSingle();
  if (!bail) return { ok: false, message: "Bail introuvable ou déjà terminé." };
  if (fin < bail.debut) return { ok: false, erreurs: { fin: "La fin doit être après le début du bail." } };

  const { error } = await supabase.from("baux").update({ fin }).eq("id", bailId);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  revalidatePath("/tableau-de-bord", "layout");
  return { ok: true, message: "Bail terminé. Le bien est de nouveau libre." };
}

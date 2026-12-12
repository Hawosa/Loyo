"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import { aujourdhui, decalerMois, moisCourant } from "@/lib/format";
import {
  choix,
  date,
  enErreur,
  ErreurSaisie,
  messageErreurBase,
  montant,
  texte,
  uuid,
  type EtatFormulaire,
} from "@/lib/validation";

const MOYENS = ["especes", "mobile_money", "virement"] as const;

/** Enregistre un paiement (total ou partiel) sur une échéance. */
export async function encaisser(_: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const { supabase } = await exigerUtilisateur();
  let mois: string;
  try {
    const echeanceId = uuid(fd, "echeance_id");
    const somme = montant(fd, "montant", "Montant");
    const payeLe = date(fd, "paye_le", "Date du paiement");
    if (payeLe > aujourdhui()) throw new ErreurSaisie("Date du paiement : elle ne peut pas être dans le futur.");
    const moyen = choix(fd, "moyen", "Moyen de paiement", MOYENS);
    const note = texte(fd, "note", "Note", { max: 280, requis: false });

    // La RLS garantit qu'on ne lit que les échéances de son agence.
    const { data: ech } = await supabase.from("vue_echeances").select("id, mois, reste_du").eq("id", echeanceId).maybeSingle();
    if (!ech) throw new ErreurSaisie("Échéance introuvable.");
    if ((ech.reste_du ?? 0) <= 0) throw new ErreurSaisie("Ce loyer est déjà entièrement payé.");
    if (somme > (ech.reste_du ?? 0))
      throw new ErreurSaisie("Le montant dépasse ce qui reste à payer pour ce mois.");

    const { error } = await supabase
      .from("paiements_loyer")
      .insert({ echeance_id: echeanceId, montant: somme, paye_le: payeLe, moyen, note });
    if (error) return { erreur: messageErreurBase(error.code, "Le paiement n'a pas pu être enregistré.") };
    mois = ech.mois ?? moisCourant();
  } catch (e) {
    return enErreur(e);
  }
  revalidatePath("/tableau-de-bord", "layout");
  redirect(mois === moisCourant() ? "/tableau-de-bord" : `/tableau-de-bord?mois=${mois.slice(0, 7)}`);
}

/** Annule un paiement saisi par erreur. */
export async function supprimerPaiement(fd: FormData) {
  const { supabase } = await exigerUtilisateur();
  const id = uuid(fd, "paiement_id");
  await supabase.from("paiements_loyer").delete().eq("id", id);
  revalidatePath("/tableau-de-bord", "layout");
}

/**
 * Charge une agence d'exemple (Kaya Immo) pour l'agence connectée uniquement.
 * Données inventées, numéros fictifs. Refusé si l'agence a déjà des biens.
 */
export async function chargerExemple() {
  const { supabase } = await exigerUtilisateur();

  const { count } = await supabase.from("biens").select("id", { count: "exact", head: true });
  if (count && count > 0) redirect("/tableau-de-bord");

  const echec = (etape: string): never => {
    throw new Error(`Chargement de l'exemple impossible (${etape}).`);
  };

  const { data: proprios } = await supabase
    .from("proprietaires")
    .insert([
      { nom_complet: "Konan Yao", telephone: "+2250700000101", pays: "Côte d'Ivoire" },
      { nom_complet: "Aminata Diallo", telephone: "+33600000102", email: "aminata.diallo@exemple.com", pays: "France" },
      { nom_complet: "Serge Kouassi", telephone: "+15140000103", email: "serge.kouassi@exemple.com", pays: "Canada" },
    ])
    .select("id, nom_complet");
  if (!proprios || proprios.length !== 3) echec("propriétaires");
  const p = Object.fromEntries(proprios!.map((x) => [x.nom_complet, x.id]));

  const { data: biens } = await supabase
    .from("biens")
    .insert([
      { proprietaire_id: p["Aminata Diallo"], nom: "Résidence Les Flamboyants, A2", quartier: "Cocody", adresse: "Rue des Jardins", type: "appartement" },
      { proprietaire_id: p["Serge Kouassi"], nom: "Villa Riviera 3", quartier: "Riviera", adresse: "Riviera 3, près du lycée", type: "villa" },
      { proprietaire_id: p["Konan Yao"], nom: "Studio Zone 4", quartier: "Marcory", adresse: "Rue du Canal", type: "studio" },
      { proprietaire_id: p["Aminata Diallo"], nom: "Appartement 8e tranche", quartier: "Angré", type: "appartement" },
      { proprietaire_id: p["Konan Yao"], nom: "Magasin Rue du Commerce", quartier: "Plateau", type: "magasin" },
      { proprietaire_id: p["Serge Kouassi"], nom: "Bureau Immeuble Alpha, 2e étage", quartier: "Plateau", type: "bureau" },
      { proprietaire_id: p["Aminata Diallo"], nom: "Studio Danga", quartier: "Cocody", type: "studio" },
      { proprietaire_id: p["Konan Yao"], nom: "Duplex Palmeraie", quartier: "Riviera", type: "villa" },
    ])
    .select("id, nom");
  if (!biens || biens.length !== 8) echec("biens");
  const b = Object.fromEntries(biens!.map((x) => [x.nom, x.id]));

  const { data: locs } = await supabase
    .from("locataires")
    .insert([
      { nom_complet: "Koffi Brou", telephone: "+2250700000001" },
      { nom_complet: "Mariam Touré", telephone: "+2250700000002" },
      { nom_complet: "Jean-Marc Aka", telephone: "+2250700000003" },
      { nom_complet: "Fatou Bamba", telephone: "+2250700000004" },
      { nom_complet: "Ibrahim Coulibaly", telephone: "+2250700000005" },
      { nom_complet: "Ange Kouadio", telephone: "+2250700000006" },
      { nom_complet: "Awa Sangaré", telephone: "+2250700000007" },
    ])
    .select("id, nom_complet");
  if (!locs || locs.length !== 7) echec("locataires");
  const l = Object.fromEntries(locs!.map((x) => [x.nom_complet, x.id]));

  const moisCourantDate = moisCourant();
  const debut = decalerMois(moisCourantDate, -8);
  // Le Duplex Palmeraie reste vacant.
  const { data: baux } = await supabase
    .from("baux")
    .insert([
      { bien_id: b["Résidence Les Flamboyants, A2"], locataire_id: l["Koffi Brou"], loyer_mensuel: 250000, jour_echeance: 5, debut },
      { bien_id: b["Villa Riviera 3"], locataire_id: l["Mariam Touré"], loyer_mensuel: 450000, jour_echeance: 5, debut },
      { bien_id: b["Studio Zone 4"], locataire_id: l["Jean-Marc Aka"], loyer_mensuel: 75000, jour_echeance: 1, debut },
      { bien_id: b["Appartement 8e tranche"], locataire_id: l["Fatou Bamba"], loyer_mensuel: 180000, jour_echeance: 28, debut },
      { bien_id: b["Magasin Rue du Commerce"], locataire_id: l["Ibrahim Coulibaly"], loyer_mensuel: 300000, jour_echeance: 1, debut },
      { bien_id: b["Bureau Immeuble Alpha, 2e étage"], locataire_id: l["Ange Kouadio"], loyer_mensuel: 350000, jour_echeance: 5, debut },
      { bien_id: b["Studio Danga"], locataire_id: l["Awa Sangaré"], loyer_mensuel: 90000, jour_echeance: 5, debut },
    ])
    .select("id, locataire_id, loyer_mensuel");
  if (!baux || baux.length !== 7) echec("baux");

  const moisListe = [decalerMois(moisCourantDate, -2), decalerMois(moisCourantDate, -1), moisCourantDate];
  for (const m of moisListe) {
    const { error } = await supabase.rpc("generer_echeances", { p_mois: m });
    if (error) echec("échéances");
  }

  const { data: echs } = await supabase
    .from("echeances")
    .select("id, bail_id, mois, montant_du, date_limite")
    .in("mois", moisListe);
  if (!echs) echec("lecture des échéances");

  const locDuBail = Object.fromEntries(baux!.map((x) => [x.id, Object.keys(l).find((k) => l[k] === x.locataire_id)]));
  const aujourd = aujourdhui();
  const payeLe = (dateLimite: string) => (dateLimite < aujourd ? dateLimite : aujourd);
  const paiements: { echeance_id: string; montant: number; paye_le: string; moyen: (typeof MOYENS)[number]; note?: string }[] = [];

  for (const e of echs!) {
    const qui = locDuBail[e.bail_id];
    const courant = e.mois === moisCourantDate;
    const precedent = e.mois === moisListe[1];
    // Deux locataires en retard ce mois-ci (échéance le 1er).
    if (courant && (qui === "Jean-Marc Aka" || qui === "Ibrahim Coulibaly")) continue;
    // Un arriéré le mois précédent.
    if (precedent && qui === "Jean-Marc Aka") continue;
    // Pas encore réglé ce mois-ci (échéance plus tard dans le mois).
    if (courant && qui === "Fatou Bamba") continue;
    // Un paiement partiel ce mois-ci.
    if (courant && qui === "Mariam Touré") {
      paiements.push({ echeance_id: e.id, montant: 200000, paye_le: payeLe(e.date_limite), moyen: "mobile_money", note: "Le reste promis en fin de mois" });
      continue;
    }
    paiements.push({
      echeance_id: e.id,
      montant: e.montant_du,
      paye_le: payeLe(e.date_limite),
      moyen: qui === "Ibrahim Coulibaly" || qui === "Ange Kouadio" ? "virement" : qui === "Koffi Brou" ? "especes" : "mobile_money",
    });
  }
  if (paiements.length) {
    const { error } = await supabase.from("paiements_loyer").insert(paiements);
    if (error) echec("paiements");
  }

  revalidatePath("/tableau-de-bord", "layout");
  redirect("/tableau-de-bord");
}


"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import { aujourdhui, decalerMois } from "@/lib/format";
import type { EtatAction } from "@/lib/types";

/**
 * Données d'exemple « Kaya Immo » : inventées, réalistes, créées
 * uniquement pour l'agence connectée. Refusé si l'agence a déjà des biens.
 */
export async function chargerExemple(): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();

  const { count } = await supabase.from("biens").select("id", { count: "exact", head: true });
  if (count) return { ok: false, message: "L'exemple ne se charge que sur une agence vide." };

  const echec = (etape: string): EtatAction => ({
    ok: false,
    message: `L'exemple n'a pas pu être chargé (${etape}). Réessaie.`,
  });

  // 1. Propriétaires : un à Abidjan, une à Paris, un à Montréal.
  const { data: proprios, error: e1 } = await supabase
    .from("proprietaires")
    .insert([
      { nom_complet: "Bernard Konan", telephone: "+2250700000010", pays: "Côte d'Ivoire" },
      { nom_complet: "Aminata Koné", telephone: "+33600000011", email: "aminata.kone@exemple.com", pays: "France" },
      { nom_complet: "Serge Kouassi", telephone: "+15140000012", pays: "Canada" },
    ])
    .select("id, nom_complet");
  if (e1 || !proprios) return echec("propriétaires");
  const p = (nom: string) => proprios.find((x) => x.nom_complet === nom)!.id;

  // 2. Biens.
  const { data: biens, error: e2 } = await supabase
    .from("biens")
    .insert([
      { nom: "Villa Les Palmiers", type: "villa", quartier: "Cocody", adresse: "Cocody Ambassades", proprietaire_id: p("Aminata Koné") },
      { nom: "Appartement A2, Résidence Akwaba", type: "appartement", quartier: "Riviera", adresse: "Riviera 3", proprietaire_id: p("Aminata Koné") },
      { nom: "Studio 4, Les Jardins", type: "studio", quartier: "Riviera", adresse: "Riviera Golf", proprietaire_id: p("Serge Kouassi") },
      { nom: "Appartement B1", type: "appartement", quartier: "Marcory", adresse: "Marcory Zone 4", proprietaire_id: p("Bernard Konan") },
      { nom: "Magasin rue du Canal", type: "magasin", quartier: "Marcory", adresse: "Marcory Résidentiel", proprietaire_id: p("Bernard Konan") },
      { nom: "Duplex Angré 8e tranche", type: "villa", quartier: "Angré", adresse: "Angré 8e tranche", proprietaire_id: p("Serge Kouassi") },
      { nom: "Bureau 302, Immeuble Lagune", type: "bureau", quartier: "Plateau", adresse: "Avenue Chardy", proprietaire_id: p("Aminata Koné") },
      { nom: "Studio 2, Angré Château", type: "studio", quartier: "Angré", adresse: "Angré Château", proprietaire_id: p("Serge Kouassi") },
    ])
    .select("id, nom");
  if (e2 || !biens) return echec("biens");
  const b = (nom: string) => biens.find((x) => x.nom === nom)!.id;

  // 3. Locataires (numéros fictifs).
  const { data: locs, error: e3 } = await supabase
    .from("locataires")
    .insert([
      { nom_complet: "Adjoua Brou", telephone: "+2250700000001" },
      { nom_complet: "Mamadou Traoré", telephone: "+2250700000002" },
      { nom_complet: "Fatou Diabaté", telephone: "+2250700000003" },
      { nom_complet: "Jean-Marc N'Guessan", telephone: "+2250700000004" },
      { nom_complet: "Awa Ouattara", telephone: "+2250700000005" },
      { nom_complet: "Christian Aka", telephone: "+2250700000006" },
      { nom_complet: "Mariam Bamba", telephone: "+2250700000007" },
    ])
    .select("id, nom_complet");
  if (e3 || !locs) return echec("locataires");
  const l = (nom: string) => locs.find((x) => x.nom_complet === nom)!.id;

  // 4. Baux (le Studio 2 d'Angré reste vacant).
  const moisCourant = `${aujourdhui().slice(0, 7)}-01`;
  const debut = `${decalerMois(moisCourant, -8)}-01`;
  const { data: baux, error: e4 } = await supabase
    .from("baux")
    .insert([
      { bien_id: b("Villa Les Palmiers"), locataire_id: l("Christian Aka"), loyer_mensuel: 450000, jour_echeance: 5, debut },
      { bien_id: b("Appartement A2, Résidence Akwaba"), locataire_id: l("Adjoua Brou"), loyer_mensuel: 200000, jour_echeance: 1, debut },
      { bien_id: b("Studio 4, Les Jardins"), locataire_id: l("Mamadou Traoré"), loyer_mensuel: 75000, jour_echeance: 5, debut },
      { bien_id: b("Appartement B1"), locataire_id: l("Fatou Diabaté"), loyer_mensuel: 150000, jour_echeance: 5, debut },
      { bien_id: b("Magasin rue du Canal"), locataire_id: l("Jean-Marc N'Guessan"), loyer_mensuel: 180000, jour_echeance: 10, debut },
      { bien_id: b("Duplex Angré 8e tranche"), locataire_id: l("Awa Ouattara"), loyer_mensuel: 350000, jour_echeance: 28, debut },
      { bien_id: b("Bureau 302, Immeuble Lagune"), locataire_id: l("Mariam Bamba"), loyer_mensuel: 300000, jour_echeance: 5, debut },
    ])
    .select("id, bien_id, loyer_mensuel, jour_echeance");
  if (e4 || !baux) return echec("baux");

  // 5. Échéances des 3 derniers mois.
  const mois = [-2, -1, 0].map((n) => `${decalerMois(moisCourant, n)}-01`);
  const lignes = mois.flatMap((m) =>
    baux.map((x) => {
      const [a, mm] = m.split("-").map(Number);
      const limite = new Date(Date.UTC(a, mm - 1, x.jour_echeance)).toISOString().slice(0, 10);
      return { bail_id: x.id, mois: m, montant_du: x.loyer_mensuel, date_limite: limite };
    }),
  );
  const { data: echeances, error: e5 } = await supabase
    .from("echeances")
    .insert(lignes)
    .select("id, bail_id, mois, montant_du, date_limite");
  if (e5 || !echeances) return echec("échéances");

  const bienDuBail = new Map(baux.map((x) => [x.id, biens.find((y) => y.id === x.bien_id)!.nom]));
  const plusJours = (iso: string, j: number) => {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + j);
    return d.toISOString().slice(0, 10);
  };
  const auj = aujourdhui();
  const borne = (iso: string) => (iso > auj ? auj : iso);

  // 6. Paiements variés.
  const paiements: { echeance_id: string; montant: number; paye_le: string; moyen: string; note?: string }[] = [];
  for (const ech of echeances) {
    const bien = bienDuBail.get(ech.bail_id)!;
    const index = mois.indexOf(ech.mois);
    const moyen = bien.startsWith("Studio") || bien.startsWith("Appartement B1") ? "mobile_money" : bien.startsWith("Bureau") || bien.startsWith("Villa") ? "virement" : "especes";

    if (index < 2) {
      // Mois passés : tout est payé, sauf le studio de Riviera le mois dernier (en retard).
      if (index === 1 && bien === "Studio 4, Les Jardins") continue;
      paiements.push({ echeance_id: ech.id, montant: ech.montant_du, paye_le: borne(plusJours(ech.date_limite, index === 0 ? 2 : -1)), moyen });
      continue;
    }
    // Mois en cours.
    if (bien === "Appartement A2, Résidence Akwaba" || bien === "Studio 4, Les Jardins") continue; // en retard
    if (bien === "Duplex Angré 8e tranche") continue; // à venir (échéance le 28)
    if (bien === "Appartement B1") {
      paiements.push({ echeance_id: ech.id, montant: 100000, paye_le: borne(ech.date_limite), moyen, note: "Le reste promis en fin de semaine" });
      continue;
    }
    if (ech.date_limite <= auj) {
      paiements.push({ echeance_id: ech.id, montant: ech.montant_du, paye_le: borne(plusJours(ech.date_limite, -1)), moyen });
    }
  }
  if (paiements.length) {
    const { error: e6 } = await supabase.from("paiements_loyer").insert(paiements);
    if (e6) return echec("paiements");
  }

  revalidatePath("/tableau-de-bord", "layout");
  redirect("/tableau-de-bord");
}

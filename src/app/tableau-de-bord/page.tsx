import type { Metadata } from "next";
import Link from "next/link";
import { BoutonEnvoi } from "@/components/formulaire";
import { BadgeStatut, EtatVide, styles } from "@/components/ui";
import { exigerUtilisateur } from "@/lib/auth";
import { decalerMois, formaterDate, formaterMois, formaterMontant, lireMois, moisCourant } from "@/lib/format";
import { STATUTS, estStatut, type Statut } from "@/lib/statut";
import { lienWhatsApp, messageRelance } from "@/lib/whatsapp";
import { chargerExemple } from "./actions";

export const metadata: Metadata = { title: "Ce mois-ci" };

const FILTRES: { valeur: "tout" | Statut; libelle: string }[] = [
  { valeur: "tout", libelle: "Tout" },
  { valeur: "en_retard", libelle: "En retard" },
  { valeur: "partielle", libelle: "Partiel" },
  { valeur: "payee", libelle: "Payé" },
  { valeur: "a_venir", libelle: "À venir" },
];

export default async function PageCeMois({ searchParams }: PageProps<"/tableau-de-bord">) {
  const { supabase, agence } = await exigerUtilisateur();
  const params = await searchParams;
  const mois = lireMois(params.mois);
  const filtreBrut = Array.isArray(params.filtre) ? params.filtre[0] : params.filtre;
  const filtre: "tout" | Statut = estStatut(filtreBrut) ? filtreBrut : "tout";

  // Crée les échéances du mois affiché (sans doublon : la fonction peut être relancée).
  await supabase.rpc("generer_echeances", { p_mois: mois });

  const [{ data: lignes, error }, { count: nbBiens }] = await Promise.all([
    supabase.from("vue_echeances").select("*").eq("mois", mois),
    supabase.from("biens").select("id", { count: "exact", head: true }),
  ]);
  if (error) throw new Error("Lecture des échéances impossible.");

  const toutes = (lignes ?? []).sort((a, b) => {
    const oa = estStatut(a.statut) ? STATUTS[a.statut].ordre : 9;
    const ob = estStatut(b.statut) ? STATUTS[b.statut].ordre : 9;
    return oa - ob || (a.date_limite ?? "").localeCompare(b.date_limite ?? "") || (a.locataire_nom ?? "").localeCompare(b.locataire_nom ?? "");
  });

  const attendu = toutes.reduce((s, l) => s + (l.montant_du ?? 0), 0);
  const encaisse = toutes.reduce((s, l) => s + Math.min(l.total_paye ?? 0, l.montant_du ?? 0), 0);
  const retards = toutes.filter((l) => l.statut === "en_retard");
  const montantRetard = retards.reduce((s, l) => s + (l.reste_du ?? 0), 0);
  const taux = attendu > 0 ? Math.round((encaisse / attendu) * 100) : 0;
  const compte = (s: Statut) => toutes.filter((l) => l.statut === s).length;
  const affichees = filtre === "tout" ? toutes : toutes.filter((l) => l.statut === filtre);

  const lien = (m: string, f = filtre) => {
    const q = new URLSearchParams();
    if (m !== moisCourant()) q.set("mois", m.slice(0, 7));
    if (f !== "tout") q.set("filtre", f);
    const s = q.toString();
    return s ? `/tableau-de-bord?${s}` : "/tableau-de-bord";
  };

  if (!nbBiens) {
    return (
      <>
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">Ce mois-ci</h1>
        <EtatVide
          titre="Ajoute tes biens pour suivre les loyers"
          texte="Enregistre un bien, son propriétaire et son locataire : Loyo prépare chaque mois la liste des loyers attendus. Tu peux aussi essayer avec une agence d'exemple."
        >
          <Link href="/tableau-de-bord/biens/nouveau" className={styles.bouton}>
            Ajouter mon premier bien
          </Link>
          <form action={chargerExemple}>
            <BoutonEnvoi variante="secondaire" enCours="Chargement…">
              Charger l&apos;exemple Kaya Immo
            </BoutonEnvoi>
          </form>
        </EtatVide>
      </>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-texte-doux">{agence.nom}</p>
          <h1 className="text-2xl font-semibold tracking-tight first-letter:uppercase">{formaterMois(mois)}</h1>
        </div>
        <nav aria-label="Changer de mois" className="flex items-center gap-2">
          <Link href={lien(decalerMois(mois, -1))} className={styles.boutonSecondaire} aria-label="Mois précédent">
            ‹ Précédent
          </Link>
          {mois !== moisCourant() ? (
            <Link href={lien(moisCourant())} className={styles.boutonSecondaire}>
              Ce mois
            </Link>
          ) : null}
          <Link href={lien(decalerMois(mois, 1))} className={styles.boutonSecondaire} aria-label="Mois suivant">
            Suivant ›
          </Link>
        </nav>
      </div>

      <dl className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-bordure bg-surface lg:grid-cols-4">
        <Chiffre libelle="Attendu" valeur={formaterMontant(attendu)} detail={`${toutes.length} échéance${toutes.length > 1 ? "s" : ""}`} />
        <Chiffre libelle="Encaissé" valeur={formaterMontant(encaisse)} detail={`${compte("payee")} payée${compte("payee") > 1 ? "s" : ""}`} />
        <Chiffre
          libelle="En retard"
          valeur={formaterMontant(montantRetard)}
          detail={`${retards.length} locataire${retards.length > 1 ? "s" : ""}`}
          danger={retards.length > 0}
        />
        <Chiffre libelle="Taux d'encaissement" valeur={`${taux} %`} detail="du montant attendu" />
      </dl>

      <nav aria-label="Filtrer" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {FILTRES.map((f) => {
          const n = f.valeur === "tout" ? toutes.length : compte(f.valeur);
          const actif = f.valeur === filtre;
          return (
            <Link
              key={f.valeur}
              href={lien(mois, f.valeur)}
              aria-current={actif ? "page" : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium ${
                actif ? "border-accent bg-accent text-sur-accent" : "border-bordure bg-surface text-texte hover:bg-surface-2"
              }`}
            >
              {f.libelle} <span className="chiffres opacity-80">{n}</span>
            </Link>
          );
        })}
      </nav>

      {toutes.length === 0 ? (
        <EtatVide
          titre="Aucun loyer attendu ce mois-ci"
          texte="Aucun bail n'est en cours sur ce mois. Mets un bien en location pour voir apparaître son loyer."
        >
          <Link href="/tableau-de-bord/biens" className={styles.bouton}>
            Voir mes biens
          </Link>
        </EtatVide>
      ) : affichees.length === 0 ? (
        <p className={`${styles.carte} px-4 py-8 text-center text-sm text-texte-doux`}>Rien dans cette catégorie.</p>
      ) : (
        <div className={`${styles.carte} overflow-hidden`}>
          <div className="hidden grid-cols-[1.4fr_1.2fr_1fr_1fr_0.8fr_auto] gap-4 border-b border-bordure bg-surface-2 px-4 py-2.5 text-xs font-medium text-texte-doux md:grid">
            <span>Locataire</span>
            <span>Bien</span>
            <span className="text-right">Dû</span>
            <span className="text-right">Reste</span>
            <span>Échéance</span>
            <span className="w-[13.5rem]">Statut</span>
          </div>
          <ul className="divide-y divide-bordure">
            {affichees.map((l) => {
              const nonPayee = l.statut !== "payee";
              const relance = lienWhatsApp(
                l.locataire_telephone,
                messageRelance({
                  locataire: l.locataire_nom ?? "",
                  mois,
                  montant: l.reste_du ?? 0,
                  bien: l.bien_nom ?? "",
                  agence: agence.nom,
                }),
              );
              return (
                <li
                  key={l.id}
                  className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-4 py-3.5 md:grid-cols-[1.4fr_1.2fr_1fr_1fr_0.8fr_auto] md:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{l.locataire_nom}</p>
                    <p className="truncate text-sm text-texte-doux md:hidden">
                      {l.bien_nom} · {l.bien_quartier}
                    </p>
                  </div>
                  <p className="hidden min-w-0 truncate text-sm md:block">
                    <Link href={`/tableau-de-bord/biens/${l.bien_id}`} className="hover:underline">
                      {l.bien_nom}
                    </Link>
                    <span className="block truncate text-texte-doux">{l.bien_quartier}</span>
                  </p>
                  <p className="chiffres text-right text-sm md:order-none">
                    <span className="font-medium">{formaterMontant(nonPayee ? l.reste_du : l.montant_du)}</span>
                    <span className="block text-texte-doux md:hidden">
                      {nonPayee && (l.total_paye ?? 0) > 0 ? `sur ${formaterMontant(l.montant_du)}` : `le ${formaterDate(l.date_limite ?? "")}`}
                    </span>
                  </p>
                  <p className="chiffres hidden text-right text-sm md:block">{formaterMontant(l.montant_du)}</p>
                  <p className="chiffres hidden text-right text-sm md:block">
                    {l.reste_du ? formaterMontant(l.reste_du) : <span className="text-texte-doux">—</span>}
                  </p>
                  <p className="chiffres hidden text-sm text-texte-doux md:block">{formaterDate(l.date_limite ?? "")}</p>
                  <div className="col-span-2 mt-2 flex items-center gap-2 md:col-span-1 md:mt-0 md:w-[13.5rem]">
                    <BadgeStatut statut={l.statut} />
                    {nonPayee ? (
                      <span className="ml-auto flex gap-2">
                        <Link
                          href={`/tableau-de-bord/encaisser/${l.id}`}
                          className="inline-flex min-h-11 items-center rounded-lg border border-bordure px-3 text-sm font-medium hover:bg-surface-2"
                        >
                          Encaisser
                        </Link>
                        <a
                          href={relance}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center rounded-lg bg-accent px-3 text-sm font-medium text-sur-accent hover:opacity-90"
                        >
                          Relancer
                        </a>
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="mt-3 text-xs text-texte-doux">
        Montants affichés : reste à payer pour les loyers non réglés. « Relancer » ouvre WhatsApp avec le message prêt ;
        rien n&apos;est envoyé sans toi.
      </p>
    </>
  );
}

function Chiffre({ libelle, valeur, detail, danger = false }: { libelle: string; valeur: string; detail: string; danger?: boolean }) {
  return (
    <div className="border-bordure p-4 [&:nth-child(-n+2)]:border-b lg:[&:nth-child(-n+2)]:border-b-0 [&:nth-child(odd)]:border-r lg:[&:not(:last-child)]:border-r">
      <dt className="text-xs font-medium text-texte-doux">{libelle}</dt>
      <dd className={`chiffres mt-1 text-lg font-semibold sm:text-xl ${danger ? "text-danger" : ""}`}>{valeur}</dd>
      <dd className="text-xs text-texte-doux">{detail}</dd>
    </div>
  );
}

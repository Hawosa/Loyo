import type { Metadata } from "next";
import Link from "next/link";
import { lireProfil } from "@/lib/auth";
import { bouton, carte } from "@/components/ui/classes";
import {
  aujourdhui,
  decalerMois,
  formaterMontant,
  lienWhatsApp,
  messageRelance,
  moisDepuisParam,
  nomDuMois,
  prenomDe,
} from "@/lib/format";
import { EnTete } from "./_composants/en-tete";
import { LigneEcheance, type DonneesLigne } from "./_composants/ligne-echeance";
import { BoutonExemple } from "./_composants/bouton-exemple";

export const metadata: Metadata = { title: "Ce mois-ci" };

const ORDRE: Record<string, number> = { en_retard: 0, partielle: 1, a_venir: 2, payee: 3 };
const FILTRES = [
  { id: "tout", libelle: "Tout" },
  { id: "en_retard", libelle: "En retard" },
  { id: "partielle", libelle: "Partiel" },
  { id: "payee", libelle: "Payé" },
  { id: "a_venir", libelle: "À venir" },
] as const;

export default async function PageCeMois({ searchParams }: PageProps<"/tableau-de-bord">) {
  const params = await searchParams;
  const { supabase, nomAgence } = await lireProfil();
  const mois = moisDepuisParam(params.mois);
  const filtre = FILTRES.some((f) => f.id === params.filtre) ? String(params.filtre) : "tout";
  const auj = aujourdhui();

  // Crée les échéances du mois affiché (sans doublon).
  await supabase.rpc("generer_echeances", { p_mois: mois });

  const [{ data: echeances }, { count: nbBiens }] = await Promise.all([
    supabase.from("vue_echeances").select("*").eq("mois", mois),
    supabase.from("biens").select("id", { count: "exact", head: true }),
  ]);
  const toutes = (echeances ?? []).sort(
    (a, b) =>
      (ORDRE[a.statut ?? ""] ?? 9) - (ORDRE[b.statut ?? ""] ?? 9) ||
      (a.date_limite ?? "").localeCompare(b.date_limite ?? "") ||
      (a.locataire_nom ?? "").localeCompare(b.locataire_nom ?? ""),
  );

  const attendu = toutes.reduce((s, e) => s + (e.montant_du ?? 0), 0);
  const encaisse = toutes.reduce((s, e) => s + Math.min(e.total_paye ?? 0, e.montant_du ?? 0), 0);
  const retards = toutes.filter((e) => e.statut === "en_retard");
  const montantRetard = retards.reduce((s, e) => s + (e.reste_du ?? 0), 0);
  const taux = attendu > 0 ? Math.round((encaisse / attendu) * 100) : 0;
  const compte = (id: string) => (id === "tout" ? toutes.length : toutes.filter((e) => e.statut === id).length);
  const visibles = filtre === "tout" ? toutes : toutes.filter((e) => e.statut === filtre);

  const lignes: DonneesLigne[] = visibles.map((e) => ({
    id: e.id!,
    locataire: e.locataire_nom ?? "",
    bien: e.bien_nom ?? "",
    bienId: e.bien_id!,
    quartier: e.bien_quartier,
    montantDu: e.montant_du ?? 0,
    reste: e.reste_du ?? 0,
    statut: e.statut ?? "a_venir",
    dateLimite: e.date_limite ?? "",
    aujourdhui: auj,
    lienRelance: lienWhatsApp(
      e.locataire_telephone,
      messageRelance({
        prenom: prenomDe(e.locataire_nom),
        mois,
        montant: e.reste_du ?? e.montant_du ?? 0,
        bien: e.bien_nom ?? "",
        agence: nomAgence,
      }),
    ),
  }));

  const precedent = decalerMois(mois, -1);
  const suivant = decalerMois(mois, 1);
  const lienMois = (m: string) => `/tableau-de-bord?mois=${m}${filtre !== "tout" ? `&filtre=${filtre}` : ""}`;

  if (!nbBiens) {
    return (
      <>
        <EnTete titre="Ce mois-ci" sousTitre={nomDuMois(mois)} />
        <div className={`${carte} px-6 py-12 text-center`}>
          <h2 className="text-lg font-semibold">Ton tableau des loyers est vide</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-texte-doux">
            Ajoute un bien, mets-le en location, et Sall Immobilier te montrera chaque mois qui a payé et qui est en retard. Tu
            peux aussi charger une agence d&apos;exemple pour faire le tour en deux minutes.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:items-start">
            <Link href="/tableau-de-bord/biens/nouveau" className={bouton.principal}>
              Ajouter mon premier bien
            </Link>
            <BoutonExemple />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <EnTete
        titre="Ce mois-ci"
        sousTitre={<span className="capitalize">{nomDuMois(mois)}</span>}
        actions={
          <nav aria-label="Changer de mois" className="flex items-center gap-1">
            <Link href={lienMois(precedent)} className={bouton.secondaire} aria-label="Mois précédent">
              ←<span className="sr-only sm:not-sr-only">Précédent</span>
            </Link>
            <Link href={lienMois(suivant)} className={bouton.secondaire} aria-label="Mois suivant">
              <span className="sr-only sm:not-sr-only">Suivant</span>→
            </Link>
          </nav>
        }
      />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-bordure bg-bordure lg:grid-cols-4">
        <div className="bg-surface p-4">
          <dt className="text-sm text-texte-doux">Attendu</dt>
          <dd className="chiffres mt-1 text-lg leading-tight font-semibold sm:text-xl">{formaterMontant(attendu, false)} <span className="text-sm font-medium">FCFA</span></dd>
        </div>
        <div className="bg-surface p-4">
          <dt className="text-sm text-texte-doux">Encaissé</dt>
          <dd className="chiffres mt-1 text-lg leading-tight font-semibold text-succes sm:text-xl">{formaterMontant(encaisse, false)} <span className="text-sm font-medium">FCFA</span></dd>
        </div>
        <div className="bg-surface p-4">
          <dt className="text-sm text-texte-doux">En retard</dt>
          <dd className="chiffres mt-1 text-lg leading-tight font-semibold text-danger sm:text-xl">{formaterMontant(montantRetard, false)} <span className="text-sm font-medium">FCFA</span></dd>
          <dd className="text-sm text-texte-doux">
            {retards.length} locataire{retards.length > 1 ? "s" : ""}
          </dd>
        </div>
        <div className="bg-surface p-4">
          <dt className="text-sm text-texte-doux">Taux d&apos;encaissement</dt>
          <dd className="chiffres mt-1 text-lg font-semibold sm:text-xl">{taux}&nbsp;%</dd>
          <dd className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${taux}%` }} />
          </dd>
        </div>
      </dl>

      <div className="mt-6">
        <nav aria-label="Filtrer les échéances" className="flex flex-wrap gap-2">
          {FILTRES.map((f) => {
            const est = f.id === filtre;
            const href = `/tableau-de-bord?mois=${mois.slice(0, 7)}${f.id !== "tout" ? `&filtre=${f.id}` : ""}`;
            return (
              <Link
                key={f.id}
                href={href}
                aria-current={est ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 sm:px-4 text-sm font-medium ${
                  est ? "border-accent bg-accent-doux text-accent" : "border-bordure bg-surface text-texte-doux hover:text-texte"
                }`}
              >
                {f.libelle}
                <span className="chiffres text-xs">{compte(f.id)}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <section aria-label="Échéances du mois" className={`${carte} mt-4`}>
        {lignes.length ? (
          <ul className="divide-y divide-bordure">
            {lignes.map((l) => (
              <LigneEcheance key={l.id} l={l} />
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-texte-doux">
            {toutes.length
              ? "Aucune échéance dans ce filtre."
              : "Aucun bail en cours ce mois-ci. Mets un bien en location depuis l'onglet Biens."}
          </p>
        )}
      </section>
    </>
  );
}

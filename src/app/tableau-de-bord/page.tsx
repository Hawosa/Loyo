import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { lireProfil } from "@/lib/auth";
import { bouton, carte } from "@/components/ui/classes";
import {
  aujourdhui,
  decalerMois,
  formaterJourComplet,
  formaterMontant,
  lienWhatsApp,
  messageRelance,
  moisDepuisParam,
  nomDuMois,
  prenomDe,
} from "@/lib/format";
import { EnTete } from "./_composants/en-tete";
import { LigneEcheance, LigneEcheanceTableau, type DonneesLigne } from "./_composants/ligne-echeance";
import { BoutonExemple } from "./_composants/bouton-exemple";
import { VisuelImmobilier } from "@/components/visuel-immobilier";
import { visuels } from "@/config/visuels";

export const metadata: Metadata = { title: "Tableau de bord" };

const ORDRE: Record<string, number> = { en_retard: 0, partielle: 1, a_venir: 2, payee: 3 };
// Par défaut, la liste ne montre que ce qui reste à encaisser :
// quand tout est payé, elle est vide. "Toutes" réaffiche les loyers payés.
const A_ENCAISSER = ["en_retard", "partielle", "a_venir"];
const FILTRE_DEFAUT = "a_encaisser";
const FILTRES = [
  { id: "a_encaisser", libelle: "À encaisser" },
  { id: "tout", libelle: "Toutes" },
  { id: "en_retard", libelle: "En retard" },
  { id: "partielle", libelle: "Partiel" },
  { id: "payee", libelle: "Payé" },
  { id: "a_venir", libelle: "À venir" },
] as const;
const MOYENS = [
  { id: "mobile_money", libelle: "Mobile money", detail: "Wave, Orange Money" },
  { id: "virement", libelle: "Virement bancaire" },
  { id: "especes", libelle: "Espèces" },
] as const;

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

function Fcfa({ valeur }: { valeur: number }) {
  return (
    <>
      {formaterMontant(valeur, false)}
      <span className="ml-1 font-sans text-xs font-medium tracking-wide text-texte-doux">FCFA</span>
    </>
  );
}

function Indicateur({ titre, valeur, note, ton, enfant }: { titre: string; valeur: ReactNode; note: ReactNode; ton?: string; enfant?: ReactNode }) {
  return (
    <div className="bg-surface p-4 sm:px-6 sm:py-5">
      <dt className="text-[13px] text-texte-doux">{titre}</dt>
      <dd className={`chiffres mt-2 font-serif text-[22px] leading-7 font-medium tracking-[-0.01em] sm:text-[28px] sm:leading-[34px] ${ton ?? ""}`}>
        {valeur}
      </dd>
      {enfant}
      <dd className="mt-1.5 text-[13px] text-texte-doux">{note}</dd>
    </div>
  );
}

export default async function PageTableauDeBord({ searchParams }: PageProps<"/tableau-de-bord">) {
  const params = await searchParams;
  const { supabase, nomAgence, whatsappAgence } = await lireProfil();
  const mois = moisDepuisParam(params.mois);
  const filtre = FILTRES.some((f) => f.id === params.filtre) ? String(params.filtre) : FILTRE_DEFAUT;
  const auj = aujourdhui();

  // Crée les échéances du mois affiché (sans doublon).
  await supabase.rpc("generer_echeances", { p_mois: mois });

  const [{ data: echeances }, { count: nbBiens }, { count: nbLoues }, { count: nbProprietaires }] = await Promise.all([
    supabase.from("vue_echeances").select("*").eq("mois", mois),
    supabase.from("biens").select("id", { count: "exact", head: true }),
    supabase.from("baux").select("id", { count: "exact", head: true }).is("fin", null),
    supabase.from("proprietaires").select("id", { count: "exact", head: true }),
  ]);
  const toutes = (echeances ?? []).sort(
    (a, b) =>
      (ORDRE[a.statut ?? ""] ?? 9) - (ORDRE[b.statut ?? ""] ?? 9) ||
      (a.date_limite ?? "").localeCompare(b.date_limite ?? "") ||
      (a.locataire_nom ?? "").localeCompare(b.locataire_nom ?? ""),
  );

  // Versements reçus sur les échéances du mois : répartition par moyen et date de solde.
  const ids = toutes.map((e) => e.id!).filter(Boolean);
  const { data: paiements } = ids.length
    ? await supabase.from("paiements_loyer").select("echeance_id, montant, moyen, paye_le").in("echeance_id", ids)
    : { data: [] as { echeance_id: string; montant: number; moyen: string; paye_le: string }[] };
  const parMoyen = new Map<string, number>();
  const dernierPaiement = new Map<string, string>();
  for (const p of paiements ?? []) {
    parMoyen.set(p.moyen, (parMoyen.get(p.moyen) ?? 0) + p.montant);
    if ((dernierPaiement.get(p.echeance_id) ?? "") < p.paye_le) dernierPaiement.set(p.echeance_id, p.paye_le);
  }
  const totalVerse = [...parMoyen.values()].reduce((s, v) => s + v, 0);

  const attendu = toutes.reduce((s, e) => s + (e.montant_du ?? 0), 0);
  const encaisse = toutes.reduce((s, e) => s + Math.min(e.total_paye ?? 0, e.montant_du ?? 0), 0);
  const restant = toutes.reduce((s, e) => s + (e.reste_du ?? 0), 0);
  const nbRestant = toutes.filter((e) => (e.reste_du ?? 0) > 0).length;
  const retards = toutes.filter((e) => e.statut === "en_retard");
  const montantRetard = retards.reduce((s, e) => s + (e.reste_du ?? 0), 0);
  const taux = attendu > 0 ? Math.round((encaisse / attendu) * 100) : 0;
  const garde = (id: string) => (e: (typeof toutes)[number]) =>
    id === "tout" || (id === "a_encaisser" ? A_ENCAISSER.includes(e.statut ?? "") : e.statut === id);
  const compte = (id: string) => toutes.filter(garde(id)).length;
  const visibles = toutes.filter(garde(filtre));
  const nbPayees = compte("payee");
  const biens = nbBiens ?? 0;
  const loues = Math.min(nbLoues ?? 0, biens);
  const occupation = biens > 0 ? Math.round((loues / biens) * 100) : 0;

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
    soldeLe: e.statut === "payee" ? (dernierPaiement.get(e.id!) ?? null) : null,
    lienRelance: lienWhatsApp(
      e.locataire_telephone,
      messageRelance({
        prenom: prenomDe(e.locataire_nom),
        mois,
        montant: e.reste_du ?? e.montant_du ?? 0,
        bien: e.bien_nom ?? "",
        agence: nomAgence,
        telephoneAgence: whatsappAgence,
      }),
    ),
  }));

  const precedent = decalerMois(mois, -1);
  const suivant = decalerMois(mois, 1);
  const lienMois = (m: string) => `/tableau-de-bord?mois=${m}${filtre !== FILTRE_DEFAUT ? `&filtre=${filtre}` : ""}`;
  const moisCourant = mois.slice(0, 7) === auj.slice(0, 7);

  if (!nbBiens) {
    return (
      <>
        <EnTete surtitre="Tableau de bord" titre="Bienvenue" sousTitre={nomAgence} />
        <div className={`${carte} grid overflow-hidden md:grid-cols-[2fr_3fr]`}>
          <VisuelImmobilier visuel={visuels.bienvenue} className="min-h-48 md:min-h-full" sizes="(min-width: 768px) 40vw, 100vw" />
          <div className="px-6 py-12 text-center md:py-14">
          <h2 className="font-serif text-2xl font-medium">Votre registre des loyers est vide</h2>
          <p className="mx-auto mt-3 max-w-md text-texte-doux">
            Ajoutez un bien et mettez-le en location : Sall Immobilier vous montrera chaque mois qui a payé et qui est en
            retard. Vous pouvez aussi charger une agence d&apos;exemple pour faire le tour en deux minutes.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:items-start">
            <Link href="/tableau-de-bord/biens/nouveau" className={bouton.principal}>
              Ajouter mon premier bien
            </Link>
            <BoutonExemple />
          </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <EnTete
        surtitre="Loyers du mois"
        titre={majuscule(nomDuMois(mois))}
        sousTitre={
          <>
            {moisCourant ? `Situation au ${formaterJourComplet(auj)}` : "Situation du mois"} · {pluriel(toutes.length, "échéance")}
          </>
        }
        actions={
          <>
            <Link href="/tableau-de-bord/biens/nouveau" className={`${bouton.secondaire} max-sm:hidden`}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Ajouter un bien
            </Link>
            <nav aria-label="Changer de mois" className="flex flex-1 overflow-hidden rounded-md border border-bordure-forte bg-surface sm:flex-none">
              <Link href={lienMois(precedent)} className="grid min-h-11 w-11 place-items-center text-texte-doux hover:bg-surface-2 hover:text-texte" aria-label="Mois précédent">
                ‹
              </Link>
              <span className="grid flex-1 place-items-center border-x border-bordure px-4 font-medium sm:min-w-36">
                {majuscule(nomDuMois(mois))}
              </span>
              <Link href={lienMois(suivant)} className="grid min-h-11 w-11 place-items-center text-texte-doux hover:bg-surface-2 hover:text-texte" aria-label="Mois suivant">
                ›
              </Link>
            </nav>
          </>
        }
      />

      {whatsappAgence ? null : (
        <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-or/50 bg-or-doux px-4 py-3 text-sm">
          <span>Ajoutez le numéro WhatsApp de votre agence : il apparaîtra dans vos relances et sur le rapport des propriétaires.</span>
          <Link href="/tableau-de-bord/parametres" className="font-medium text-accent underline-offset-2 hover:underline">
            Ajouter le numéro
          </Link>
        </p>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-bordure bg-bordure xl:grid-cols-4">
        <Indicateur titre="Loyers attendus" valeur={<Fcfa valeur={attendu} />} note={pluriel(toutes.length, "échéance")} />
        <Indicateur
          titre="Encaissé"
          valeur={<Fcfa valeur={encaisse} />}
          enfant={
            <dd className="mt-3 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div className="h-full bg-accent" style={{ width: `${taux}%` }} />
            </dd>
          }
          note={
            <>
              <span className="chiffres font-medium text-texte">{taux}&nbsp;%</span> de recouvrement
            </>
          }
        />
        <Indicateur titre="Reste à encaisser" valeur={<Fcfa valeur={restant} />} note={pluriel(nbRestant, "locataire")} />
        <Indicateur
          titre="En retard"
          valeur={<Fcfa valeur={montantRetard} />}
          ton={montantRetard > 0 ? "text-danger" : undefined}
          note={
            retards.length ? (
              <>
                <span className="font-medium text-danger">{pluriel(retards.length, "locataire")}</span> après la date limite
              </>
            ) : (
              "Aucun retard"
            )
          }
        />
      </dl>

      <section aria-labelledby="titre-echeances" className={`${carte} mt-8`}>
        <div className="flex flex-col gap-4 border-b border-bordure p-4 sm:px-6 sm:py-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 id="titre-echeances" className="text-base font-semibold">
              Échéances du mois
            </h2>
            <p className="text-[13px] text-texte-doux">
              {filtre === "a_encaisser" ? "Ce qui reste à encaisser : les retards en premier, puis par date limite." : "Les retards en premier, puis par date limite."}
            </p>
          </div>
          <nav aria-label="Filtrer les échéances" className="-mx-1 flex gap-1 overflow-x-auto rounded-lg bg-surface-2 p-1 sm:mx-0 sm:self-start xl:self-auto">
            {FILTRES.map((f) => {
              const est = f.id === filtre;
              const href = `/tableau-de-bord?mois=${mois.slice(0, 7)}${f.id !== FILTRE_DEFAUT ? `&filtre=${f.id}` : ""}`;
              return (
                <Link
                  key={f.id}
                  href={href}
                  aria-current={est ? "page" : undefined}
                  className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium whitespace-nowrap ${
                    est ? "bg-surface text-texte shadow-[0_1px_2px_rgba(23,63,58,0.08)] ring-1 ring-bordure" : "text-texte-doux hover:text-texte"
                  }`}
                >
                  {f.libelle}
                  <span className="chiffres text-xs text-texte-doux">{compte(f.id)}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {lignes.length ? (
          <>
            <table className="hidden w-full border-collapse text-left lg:table">
              <thead>
                <tr className="border-b border-bordure bg-fond text-[11px] leading-4 font-medium tracking-[0.08em] text-texte-doux uppercase">
                  <th scope="col" className="py-3 pr-4 pl-6 font-medium">Locataire</th>
                  <th scope="col" className="px-4 py-3 font-medium">Bien</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date limite</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Loyer</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Reste dû</th>
                  <th scope="col" className="px-4 py-3 font-medium">Statut</th>
                  <th scope="col" className="py-3 pr-6 pl-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l) => (
                  <LigneEcheanceTableau key={l.id} l={l} />
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-bordure lg:hidden">
              {lignes.map((l) => (
                <LigneEcheance key={l.id} l={l} />
              ))}
            </ul>
          </>
        ) : (
          filtre === "a_encaisser" && toutes.length ? (
            <div className="px-6 py-12 text-center">
              <p className="font-serif text-xl font-medium">Tous les loyers de {nomDuMois(mois)} sont encaissés</p>
              <p className="mt-2 text-texte-doux">Il ne reste rien à encaisser ce mois-ci.</p>
              <Link
                href={`/tableau-de-bord?mois=${mois.slice(0, 7)}&filtre=payee`}
                className="mt-4 inline-block font-medium text-accent underline-offset-2 hover:underline"
              >
                Voir {nbPayees > 1 ? `les ${nbPayees} loyers payés` : "le loyer payé"}
              </Link>
            </div>
          ) : (
            <p className="px-6 py-12 text-center text-texte-doux">
              {toutes.length
                ? "Aucune échéance dans ce filtre."
                : "Aucun bail en cours ce mois-ci. Mettez un bien en location depuis l'espace Biens."}
            </p>
          )
        )}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="titre-parc" className={carte}>
          <div className="border-b border-bordure p-4 sm:px-6 sm:py-5">
            <h2 id="titre-parc" className="text-base font-semibold">
              Occupation du parc
            </h2>
            <p className="text-[13px] text-texte-doux">
              {pluriel(biens, "bien")} géré{biens > 1 ? "s" : ""} pour {pluriel(nbProprietaires ?? 0, "propriétaire")}
            </p>
          </div>
          <div className="p-4 sm:px-6 sm:py-5">
            <p className="flex items-baseline gap-2">
              <span className="chiffres font-serif text-[40px] leading-[44px] font-medium">{occupation}&nbsp;%</span>
              <span className="text-[13px] text-texte-doux">loués</span>
            </p>
            <div className="mt-4 mb-2 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
              {loues > 0 ? <div className="bg-accent" style={{ flex: loues }} /> : null}
              {biens - loues > 0 ? <div className="bg-bordure-forte" style={{ flex: biens - loues }} /> : null}
            </div>
            <dl>
              <div className="flex justify-between border-b border-bordure py-2.5">
                <dt className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-2 w-2 rounded-xs bg-accent" />
                  Loués
                </dt>
                <dd className="chiffres font-medium">{loues}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-2 w-2 rounded-xs bg-bordure-forte" />
                  Vacants
                </dt>
                <dd className="chiffres font-medium">{biens - loues}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section aria-labelledby="titre-moyens" className={carte}>
          <div className="border-b border-bordure p-4 sm:px-6 sm:py-5">
            <h2 id="titre-moyens" className="text-base font-semibold">
              Encaissements par moyen
            </h2>
            <p className="text-[13px] text-texte-doux">Loyers de {nomDuMois(mois)}</p>
          </div>
          <div className="p-4 sm:px-6 sm:py-5">
            {totalVerse > 0 ? (
              <dl>
                {MOYENS.map((m, i) => (
                  <div key={m.id} className={`flex items-baseline justify-between gap-4 py-2.5 ${i < MOYENS.length - 1 ? "border-b border-bordure" : ""}`}>
                    <dt>
                      {m.libelle}
                      {"detail" in m ? <span className="text-texte-doux"> · {m.detail}</span> : null}
                    </dt>
                    <dd className="chiffres font-medium whitespace-nowrap">
                      <Fcfa valeur={parMoyen.get(m.id) ?? 0} />
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="py-6 text-center text-texte-doux">Aucun encaissement enregistré pour ce mois.</p>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

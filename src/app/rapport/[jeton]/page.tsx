import type { Metadata } from "next";
import Link from "next/link";
import { SymboleLoyo } from "@/components/logo";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { bouton, carte } from "@/components/ui/classes";
import { creerClientPublic } from "@/lib/supabase/public";
import { decalerMois, formaterMontant, formaterTelephone, lienWhatsApp, moisDepuisParam, nomDuMois } from "@/lib/format";
import { BoutonImprimer } from "./bouton-imprimer";

export const metadata: Metadata = {
  title: "Rapport des loyers",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

function LienInvalide() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <SymboleLoyo className="h-8 w-8" />
      <h1 className="text-xl font-semibold">Lien invalide ou expiré</h1>
      <p className="text-sm text-texte-doux">Demande un nouveau lien à ton agence.</p>
    </main>
  );
}

export default async function PageRapport({ params, searchParams }: PageProps<"/rapport/[jeton]">) {
  const { jeton } = await params;
  const { mois: paramMois } = await searchParams;
  if (!/^[A-Za-z0-9]{32,128}$/.test(jeton)) return <LienInvalide />;

  const mois = moisDepuisParam(paramMois);
  const supabase = creerClientPublic();
  const [{ data, error }, { data: whatsapp }] = await Promise.all([
    supabase.rpc("rapport_proprietaire", { p_jeton: jeton, p_mois: mois }),
    supabase.rpc("whatsapp_agence_rapport", { p_jeton: jeton }),
  ]);
  if (error || !data?.length) return <LienInvalide />;

  const { proprietaire_nom, agence_nom } = data[0];
  // Numéro WhatsApp de l'agence (null s'il n'est pas saisi) : sans numéro, pas de bouton.
  const agenceWhatsapp = typeof whatsapp === "string" ? whatsapp : null;
  const lignes = data.filter((l) => l.bien_nom);
  const du = lignes.reduce((s, l) => s + (l.montant_du ?? 0), 0);
  const paye = lignes.reduce((s, l) => s + Math.min(l.total_paye ?? 0, l.montant_du ?? 0), 0);
  const base = `/rapport/${jeton}`;

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-12">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-texte-doux">{agence_nom ?? "Votre agence"}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Loyers de {proprietaire_nom}</h1>
          <p className="mt-1 capitalize text-texte-doux">{nomDuMois(mois)}</p>
        </div>
        <SymboleLoyo className="h-7 w-7 shrink-0" />
      </header>

      <nav aria-label="Changer de mois" className="sans-impression mt-6 flex flex-wrap gap-2">
        <Link href={`${base}?mois=${decalerMois(mois, -1)}`} className={bouton.secondaire} rel="nofollow">
          ← Mois précédent
        </Link>
        <Link href={`${base}?mois=${decalerMois(mois, 1)}`} className={bouton.secondaire} rel="nofollow">
          Mois suivant →
        </Link>
        <BoutonImprimer />
      </nav>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-bordure bg-bordure">
        <div className="bg-surface p-4">
          <dt className="text-sm text-texte-doux">Total dû</dt>
          <dd className="chiffres mt-1 text-xl font-semibold">{formaterMontant(du)}</dd>
        </div>
        <div className="bg-surface p-4">
          <dt className="text-sm text-texte-doux">Total encaissé</dt>
          <dd className="chiffres mt-1 text-xl font-semibold text-succes">{formaterMontant(paye)}</dd>
        </div>
      </dl>

      <section className={`${carte} mt-4`} aria-label="Biens">
        {lignes.length ? (
          <ul className="divide-y divide-bordure">
            {lignes.map((l, i) => (
              <li key={`${l.bien_nom}-${i}`} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-medium">{l.bien_nom}</p>
                  <p className="text-sm text-texte-doux">{l.quartier}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <BadgeStatut statut={l.statut} />
                  {l.montant_du ? (
                    <p className="chiffres text-sm text-texte-doux">
                      {formaterMontant(l.total_paye)} / {formaterMontant(l.montant_du)}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-texte-doux">Aucun bien à afficher.</p>
        )}
      </section>

      {agenceWhatsapp ? (
        <section className={`${carte} sans-impression mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`} aria-label="Contacter l'agence">
          <div>
            <p className="font-medium">Une question sur vos loyers ?</p>
            <p className="text-sm text-texte-doux">
              {agence_nom ?? "Votre agence"} · <span className="whitespace-nowrap">{formaterTelephone(agenceWhatsapp)}</span>
            </p>
          </div>
          <a
            href={lienWhatsApp(agenceWhatsapp, `Bonjour, je suis ${proprietaire_nom}. J'ai une question sur le rapport de ${nomDuMois(mois)}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className={bouton.principal}
          >
            Écrire à l&apos;agence sur WhatsApp
          </a>
        </section>
      ) : null}

      <footer className="mt-8 text-center text-xs text-texte-doux">
        Rapport tenu à jour par {agence_nom ?? "votre agence"} avec Sall Immobilier. Ce lien est personnel : ne le partagez pas.
      </footer>
    </main>
  );
}

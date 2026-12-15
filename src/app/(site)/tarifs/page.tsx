import type { Metadata } from "next";
import Link from "next/link";
import { bouton } from "@/components/ui/classes";
import { plans, planSurDemande, site } from "@/config/site";
import { formaterMontant } from "@/lib/format";

export const metadata: Metadata = { title: "Tarifs", description: "Les plans de Sall Immobilier : gratuit jusqu'à 5 biens, Agence à 15 000 FCFA par mois." };

const inclus = [
  "Tableau des loyers du mois",
  "Relance WhatsApp en un clic",
  "Rapport par propriétaire, par lien secret",
  "Encaissements partiels, espèces, Mobile Money, virement",
  "Données isolées par agence, hébergées en Europe",
];

export default function PageTarifs() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tarifs</h1>
      <p className="mt-3 max-w-2xl text-texte-doux">
        Prix en {site.devise}, par mois et par agence. Toutes les fonctions sont incluses dans chaque plan : seul le
        nombre de biens change.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <section className="rounded-xl border border-bordure bg-surface p-6">
          <h2 className="font-semibold">{plans.gratuit.nom}</h2>
          <p className="chiffres mt-3 text-3xl font-semibold">Gratuit</p>
          <p className="mt-1 text-sm text-texte-doux">Jusqu&apos;à {plans.gratuit.limiteBiens} biens</p>
          <p className="mt-4 text-sm text-texte-doux">{plans.gratuit.description}</p>
          <Link href="/inscription" className={`${bouton.secondaire} mt-6 w-full`}>
            Commencer
          </Link>
        </section>
        <section className="rounded-xl border-2 border-accent bg-surface p-6">
          <h2 className="font-semibold text-accent">{plans.pro.nom}</h2>
          <p className="chiffres mt-3 text-3xl font-semibold">
            {formaterMontant(plans.pro.prix, false)}
            <span className="text-base font-normal text-texte-doux"> FCFA / mois</span>
          </p>
          <p className="mt-1 text-sm text-texte-doux">Jusqu&apos;à {plans.pro.limiteBiens} biens</p>
          <p className="mt-4 text-sm text-texte-doux">{plans.pro.description}</p>
          <Link href="/inscription" className={`${bouton.principal} mt-6 w-full`}>
            Créer mon agence
          </Link>
        </section>
        <section className="rounded-xl border border-bordure bg-surface p-6">
          <h2 className="font-semibold">{planSurDemande.nom}</h2>
          <p className="mt-3 text-3xl font-semibold">Sur demande</p>
          <p className="mt-1 text-sm text-texte-doux">Jusqu&apos;à {planSurDemande.limiteBiens} biens</p>
          <p className="mt-4 text-sm text-texte-doux">
            À titre indicatif, autour de {formaterMontant(planSurDemande.prixIndicatif)} par mois. Écris-nous : {site.contact}
          </p>
        </section>
      </div>

      <section className="mt-12">
        <h2 className="text-lg font-semibold">Inclus dans tous les plans</h2>
        <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {inclus.map((i) => (
            <li key={i} className="flex gap-3 text-texte-doux">
              <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-accent" />
              {i}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-texte-doux">
          Sans engagement. Le paiement de l&apos;abonnement en ligne arrive bientôt ; en attendant, le plan Agence
          s&apos;active sur demande.
        </p>
      </section>
    </main>
  );
}

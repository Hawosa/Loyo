import Link from "next/link";
import { VisuelImmobilier } from "@/components/visuel-immobilier";
import { Apparition } from "@/components/apparition";
import { DiaporamaOuverture } from "@/components/diaporama-ouverture";
import { diaporama, galerie } from "@/config/visuels";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { bouton } from "@/components/ui/classes";
import { plans, planSurDemande } from "@/config/site";
import { formaterMontant } from "@/lib/format";

const avant = [
  "Le cahier ouvert, tu appelles les locataires un par un.",
  "Tu recopies les montants dans Excel le soir.",
  "Tu envoies des captures d'écran WhatsApp à chaque propriétaire.",
  "Les retards se découvrent tard, et les loyers dorment.",
];
const apres = [
  "Le matin, la liste des retards est déjà triée, en tête de l'écran.",
  "Un paiement reçu ? Deux touches, le tableau est à jour.",
  "Un locataire oublie ? Un bouton ouvre WhatsApp avec le message prêt.",
  "Le propriétaire consulte son rapport quand il veut, depuis Paris ou Montréal.",
];

const situations = [
  {
    moment: "Lundi 6, 8 h",
    titre: "Tu sais qui n'a pas payé avant ton premier café",
    texte:
      "Le tableau du mois classe chaque bail : payé, partiel, en retard ou à venir. Les retards remontent en premier, avec le reste dû. Le montant total attendu et le taux d'encaissement sont en haut.",
  },
  {
    moment: "Lundi 6, 8 h 05",
    titre: "Tu relances sans chercher le numéro",
    texte:
      "Sur la ligne de Mamadou, tu touches « Relancer ». WhatsApp s'ouvre avec : « Bonjour Mamadou, votre loyer de décembre (75 000 FCFA) pour Studio 4 n'est pas encore réglé. Merci de nous contacter. » Tu relis, tu envoies. Rien ne part sans toi.",
  },
  {
    moment: "Mercredi 8, 17 h",
    titre: "Fatou passe à l'agence avec 100 000 FCFA sur 150 000",
    texte:
      "Tu touches « Encaisser », le reste dû est déjà prérempli : tu corriges le montant, choisis espèces ou Mobile Money, et valides. La ligne passe en « Partiel », le reste à payer est calculé.",
  },
];

const faq = [
  {
    q: "Où sont stockées mes données ?",
    r: "Chez Supabase, dans un centre de données en Europe (Paris). Chaque agence a son propre espace : la base de données elle-même refuse qu'une agence lise ou relie les données d'une autre.",
  },
  {
    q: "Un propriétaire peut-il voir les biens des autres ?",
    r: "Non. Son lien de rapport est secret, long de 64 caractères, et ne montre que ses biens. Tu peux le régénérer à tout moment : l'ancien lien cesse aussitôt de fonctionner.",
  },
  {
    q: "Sall Immobilier envoie-t-il des messages WhatsApp à ma place ?",
    r: "Non. Sall Immobilier prépare le message et ouvre WhatsApp sur ton téléphone. C'est toi qui envoies, depuis ton propre numéro.",
  },
  {
    q: "Les locataires paient-ils dans Sall Immobilier ?",
    r: "Pas pour l'instant. Tu enregistres les paiements reçus (espèces, Mobile Money, virement). Le paiement en ligne n'est pas prévu dans cette première version.",
  },
  {
    q: "Y a-t-il un engagement ?",
    r: "Aucun. Le plan Découverte est gratuit jusqu'à 5 biens, sans carte. Le plan Agence se paie au mois et s'arrête quand tu veux.",
  },
  {
    q: "Plusieurs collaborateurs peuvent-ils utiliser le même compte ?",
    r: "Aujourd'hui, un compte correspond à une agence et à un accès. Les accès multiples par agence viendront plus tard.",
  },
];

export default function Accueil() {
  return (
    <main>
      {/* Ouverture : grande photo d'immeuble, façon agence immobilière */}
      <section className="relative isolate overflow-hidden bg-nav-fond">
        <div className="absolute inset-0 -z-10">
          <DiaporamaOuverture diapos={diaporama} />
        </div>
        <div className="absolute inset-0 -z-10 bg-voile/55" aria-hidden="true" />
        <div className="mx-auto flex min-h-[78svh] max-w-6xl flex-col justify-end px-5 pt-24 pb-14 sm:pb-20">
          <p className="text-xs font-medium tracking-[0.25em] text-or uppercase motion-safe:animate-entree">Gestion locative · Dakar</p>
          <span className="mt-4 block h-px w-16 bg-or motion-safe:animate-entree [animation-delay:120ms]" aria-hidden="true" />
          <h1 className="mt-6 max-w-3xl font-serif text-4xl leading-tight font-medium text-nav-actif motion-safe:animate-entree [animation-delay:220ms] sm:text-6xl">
            Chaque matin, tu sais qui n&apos;a pas payé.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-nav-actif/85 motion-safe:animate-entree [animation-delay:380ms]">
            Sall Immobilier montre les loyers en retard en dix secondes, relance le locataire en un clic sur WhatsApp et envoie le
            rapport au propriétaire, même s&apos;il vit à l&apos;étranger.
          </p>
          <div className="mt-8 flex flex-col gap-3 motion-safe:animate-entree [animation-delay:520ms] sm:flex-row">
            <Link href="/inscription" className={bouton.secondaire}>
              Créer mon agence gratuitement
            </Link>
            <Link
              href="/tarifs"
              className="inline-flex min-h-11 items-center justify-center rounded-md border border-nav-actif/60 px-4 text-sm font-medium text-nav-actif transition-colors hover:bg-nav-actif/10"
            >
              Voir les tarifs
            </Link>
          </div>
          <p className="mt-4 text-sm text-nav-actif/75 motion-safe:animate-entree [animation-delay:620ms]">Gratuit jusqu&apos;à 5 biens. Sans carte bancaire.</p>
        </div>
      </section>

      {/* Galerie : les biens gérés */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <Apparition>
          <p className="text-xs font-medium tracking-[0.25em] text-or-texte uppercase">Votre patrimoine en gestion</p>
          <h2 className="mt-3 max-w-2xl font-serif text-3xl font-medium tracking-tight sm:text-4xl">
            Immeubles, villas, appartements : un seul registre
          </h2>
        </Apparition>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {galerie.map((g, i) => (
            <Apparition as="li" key={g.titre} delai={i * 120} className="group">
              <VisuelImmobilier
                visuel={g.visuel}
                className="aspect-[3/4] rounded-lg border border-bordure [&_img]:transition-transform [&_img]:duration-[1200ms] [&_img]:ease-out motion-safe:group-hover:[&_img]:scale-105"
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              />
              <h3 className="mt-4 font-serif text-xl font-medium">{g.titre}</h3>
              <span className="mt-2 block h-px w-10 bg-or transition-all duration-500 group-hover:w-20" aria-hidden="true" />
              <p className="mt-3 text-sm text-texte-doux">{g.texte}</p>
            </Apparition>
          ))}
        </ul>
      </section>

      {/* Avant / après */}
      <Apparition>
      <section className="border-y border-bordure bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            La fin du mois sans le cahier ni la tournée d&apos;appels
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-0 md:divide-x md:divide-bordure">
            <div className="md:pr-10">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-texte-doux">Aujourd&apos;hui</h3>
              <ul className="mt-4 space-y-4">
                {avant.map((t) => (
                  <li key={t} className="flex gap-3 text-texte-doux">
                    <span aria-hidden="true" className="mt-2 h-px w-4 shrink-0 bg-bordure-forte" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:pl-10">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-accent">Avec Sall Immobilier</h3>
              <ul className="mt-4 space-y-4">
                {apres.map((t) => (
                  <li key={t} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2 h-px w-4 shrink-0 bg-accent" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
      </Apparition>

      {/* Trois fonctions, trois situations */}
      <Apparition>
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">Une semaine à l&apos;agence, avec Sall Immobilier</h2>
        <ol className="mt-10 space-y-10">
          {situations.map((s, i) => (
            <li key={s.titre} className="grid gap-3 border-l-2 border-bordure pl-6 md:grid-cols-[180px_1fr] md:gap-10 md:border-l-0 md:pl-0">
              <p className="chiffres text-sm font-medium text-accent md:border-r md:border-bordure md:pr-6 md:text-right">
                {String(i + 1).padStart(2, "0")} · {s.moment}
              </p>
              <div className="max-w-2xl">
                <h3 className="text-lg font-semibold">{s.titre}</h3>
                <p className="mt-2 text-texte-doux">{s.texte}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      </Apparition>

      {/* Rapport propriétaire */}
      <Apparition>
      <section className="border-y border-bordure bg-surface-2">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 lg:grid-cols-2">
          <div className="order-2 rounded-xl border border-bordure bg-surface p-5 lg:order-1">
            <p className="text-xs text-texte-doux">Kaya Immo · rapport de décembre</p>
            <p className="mt-1 font-semibold">Loyers de Aminata Fall</p>
            <ul className="mt-4 divide-y divide-bordure text-sm">
              {[
                ["Villa Les Palmiers", "Almadies", "payee"],
                ["Appartement A2", "Mermoz", "en_retard"],
                ["Bureau 302", "Plateau", "payee"],
              ].map(([nom, q, s]) => (
                <li key={nom} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <span className="font-medium">{nom}</span> <span className="text-texte-doux">· {q}</span>
                  </span>
                  <BadgeStatut statut={s} />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-between border-t border-bordure pt-3 text-sm">
              <span className="text-texte-doux">Encaissé</span>
              <span className="chiffres font-medium">
                {formaterMontant(750000)} / {formaterMontant(950000)}
              </span>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Le propriétaire à Paris voit ses loyers sans t&apos;appeler</h2>
            <p className="mt-4 text-texte-doux">
              Beaucoup de propriétaires vivent loin de Dakar. Plutôt que des captures d&apos;écran, tu leur envoies
              une fois un lien secret. Ils y voient leurs biens, le statut de chaque loyer du mois, le total dû et le
              total encaissé. Sans compte, sans mot de passe, lisible sur téléphone et imprimable.
            </p>
            <p className="mt-4 text-texte-doux">
              Le lien ne montre que ses biens à lui. S&apos;il circule trop, tu le régénères en un clic.
            </p>
          </div>
        </div>
      </section>
      </Apparition>

      {/* Tarifs */}
      <Apparition>
      <section className="mx-auto max-w-6xl px-5 py-16" aria-labelledby="titre-tarifs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 id="titre-tarifs" className="text-2xl font-semibold tracking-tight sm:text-3xl">Des prix pensés pour une agence</h2>
          <Link href="/tarifs" className="text-sm font-medium text-accent hover:underline">
            Détail des plans →
          </Link>
        </div>
        <div className="mt-8 overflow-hidden rounded-xl border border-bordure bg-surface">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-bordure">
              <tr>
                <th scope="row" className="px-3 py-4 font-semibold sm:px-5">{plans.gratuit.nom}</th>
                <td className="px-3 py-4 text-texte-doux">Jusqu&apos;à {plans.gratuit.limiteBiens} biens</td>
                <td className="chiffres px-3 py-4 text-right font-medium sm:px-5">Gratuit</td>
              </tr>
              <tr className="bg-accent-doux">
                <th scope="row" className="px-3 py-4 font-semibold sm:px-5 text-accent">{plans.pro.nom}</th>
                <td className="px-3 py-4">Jusqu&apos;à {plans.pro.limiteBiens} biens</td>
                <td className="chiffres px-3 py-4 text-right font-medium sm:px-5">{formaterMontant(plans.pro.prix)} / mois</td>
              </tr>
              <tr>
                <th scope="row" className="px-3 py-4 font-semibold sm:px-5">{planSurDemande.nom}</th>
                <td className="px-3 py-4 text-texte-doux">Jusqu&apos;à {planSurDemande.limiteBiens} biens</td>
                <td className="px-5 py-4 text-right font-medium">Sur demande</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      </Apparition>

      {/* FAQ */}
      <Apparition>
      <section className="border-t border-bordure bg-surface">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Questions franches</h2>
          <div className="divide-y divide-bordure border-y border-bordure">
            {faq.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {f.q}
                  <span aria-hidden="true" className="text-texte-doux transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-texte-doux">{f.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      </Apparition>

      {/* Appel final */}
      <Apparition>
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-accent px-6 py-10 text-sur-accent sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Essaie avec l&apos;agence d&apos;exemple</h2>
            <p className="mt-2 opacity-90">Crée ton compte, charge l&apos;exemple Kaya Immo, et vois ton mois en deux minutes.</p>
          </div>
          <Link
            href="/inscription"
            className="inline-flex min-h-11 shrink-0 items-center rounded-lg bg-surface px-5 text-sm font-medium text-accent hover:bg-surface-2"
          >
            Créer mon agence
          </Link>
        </div>
      </section>
      </Apparition>
    </main>
  );
}

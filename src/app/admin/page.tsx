import Link from "next/link";
import { Activity, AlertCircle, Banknote, BadgeCheck, CalendarClock, Clock, Inbox, UserPlus, Users, Wallet } from "lucide-react";
import { titreAdmin, lireComptes, lireJournal, lirePaiements } from "@/lib/admin";
import { derniereVue, estPayant, etatAbonnement, LIBELLES_ACTION } from "@/lib/abonnement";
import { formaterDateHeure, formaterMontant, ilYA, joursRestants , instant } from "@/lib/format";
import { carte } from "@/components/ui/classes";
import { BadgeEtat, CarteChiffre, EnTete, EtatVide, Section } from "./_composants/ui";
import { GraphiqueInscriptions } from "./_composants/graphique";

export const generateMetadata = titreAdmin("Vue d'ensemble");

const JOUR = 86_400_000;
const pluriel = (n: number, mot: string, motPluriel = `${mot}s`) => `${n} ${n > 1 ? motPluriel : mot}`;
const signe = (n: number) => (n > 0 ? `+${n}` : `${n}`);

function moisDe(iso: string) {
  return iso.slice(0, 7);
}

export default async function PageVueEnsemble() {
  const [comptes, paiements, journal] = await Promise.all([lireComptes(), lirePaiements(), lireJournal()]);
  const maintenant = instant();
  const il30j = maintenant - 30 * JOUR;
  const il60j = maintenant - 60 * JOUR;
  const il7j = maintenant - 7 * JOUR;

  // Inscrits
  const inscrits30 = comptes.filter((c) => new Date(c.inscrit_le).getTime() >= il30j).length;
  const inscritsAvant = comptes.filter((c) => {
    const t = new Date(c.inscrit_le).getTime();
    return t >= il60j && t < il30j;
  }).length;

  // Actifs : connexion ou activité dans les 7 derniers jours
  const actifs = comptes.filter((c) => {
    const d = derniereVue(c.derniere_connexion, c.derniere_activite);
    return d && new Date(d).getTime() >= il7j;
  }).length;

  // Abonnés payants
  const payants = comptes.filter((c) => estPayant(c.statut, c.fin, c.prix_mensuel, maintenant)).length;
  const activations30 = journal.filter((j) => j.action === "activer" && new Date(j.created_at).getTime() >= il30j).length;

  // Encaissé (paiements validés)
  const valides = paiements.filter((p) => p.statut === "valide");
  const ceMois = new Date().toISOString().slice(0, 7);
  const d = new Date();
  const moisPrecedent = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  const encaisse = valides.filter((p) => moisDe(p.cree_le) === ceMois).reduce((s, p) => s + p.montant, 0);
  const encaisseAvant = valides.filter((p) => moisDe(p.cree_le) === moisPrecedent).reduce((s, p) => s + p.montant, 0);

  // Inscriptions par jour, 30 derniers jours (jour 0 = il y a 29 jours)
  const jours = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(maintenant - (29 - i) * JOUR).toISOString().slice(0, 10);
    return { date, n: comptes.filter((c) => c.inscrit_le.slice(0, 10) === date).length };
  });

  // À traiter
  const essaisFinissant = comptes.filter((c) => {
    if (c.statut !== "essai" || !c.fin) return false;
    const r = new Date(c.fin).getTime() - maintenant;
    return r > 0 && r <= 3 * JOUR;
  });
  const aRelancer = comptes.filter((c) => {
    if (!c.fin || c.statut === "suspendu") return false;
    const t = new Date(c.fin).getTime();
    return t <= maintenant && t > il7j;
  });
  const aVerifier = paiements.filter((p) => p.statut === "a_verifier");
  const nbATraiter = essaisFinissant.length + aRelancer.length + aVerifier.length;

  // Activité récente : inscriptions, paiements, actions admin
  type Evenement = { quand: string; Icone: typeof Users; texte: string; lien: string };
  const evenements: Evenement[] = [
    ...comptes.map((c) => ({ quand: c.inscrit_le, Icone: UserPlus, texte: `Inscription de ${c.nom_agence ?? c.email ?? "un compte"}`, lien: `/admin/utilisateurs/${c.user_id}` })),
    ...paiements.map((p) => ({ quand: p.cree_le, Icone: Banknote, texte: `Paiement de ${formaterMontant(p.montant)} · ${p.nom_agence ?? p.email ?? ""}`, lien: `/admin/utilisateurs/${p.user_id}` })),
    ...journal.map((j) => ({ quand: j.created_at, Icone: Activity, texte: `${LIBELLES_ACTION[j.action] ?? j.action} · ${j.cible_nom ?? j.cible_email ?? "compte supprimé"}`, lien: j.cible ? `/admin/utilisateurs/${j.cible}` : "/admin/journal" })),
  ]
    .sort((a, b) => b.quand.localeCompare(a.quand))
    .slice(0, 10);

  return (
    <>
      <EnTete surtitre="Admin" titre="Vue d'ensemble" sousTitre={nbATraiter ? `${pluriel(nbATraiter, "point")} à traiter aujourd'hui.` : "Rien à traiter aujourd'hui."} />

      <dl className={`${carte} grid grid-cols-2 gap-px overflow-hidden bg-bordure lg:grid-cols-4`}>
        <CarteChiffre Icone={Users} titre="Inscrits" valeur={comptes.length} note={`${signe(inscrits30)} en 30 jours${inscritsAvant ? ` (${inscritsAvant} les 30 jours d'avant)` : ""}`} />
        <CarteChiffre Icone={Clock} titre="Actifs (7 jours)" valeur={actifs} note={comptes.length ? `${Math.round((actifs / comptes.length) * 100)} % des inscrits` : "Aucun inscrit"} />
        <CarteChiffre Icone={BadgeCheck} titre="Abonnés payants" valeur={payants} note={`${signe(activations30)} activation${activations30 > 1 ? "s" : ""} en 30 jours`} />
        <CarteChiffre
          Icone={Wallet}
          titre="Encaissé ce mois‑ci"
          valeur={formaterMontant(encaisse)}
          note={encaisseAvant ? `${formaterMontant(encaisseAvant)} le mois dernier` : "Rien le mois dernier"}
        />
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Section titre="Inscriptions des 30 derniers jours" aDroite={<span className="chiffres shrink-0 text-[13px] whitespace-nowrap text-texte-doux">{pluriel(inscrits30, "inscription")}</span>}>
          <div className="px-4 py-5 sm:px-5">
            <GraphiqueInscriptions jours={jours} />
          </div>
        </Section>

        <Section titre="À traiter" aDroite={nbATraiter ? <span className="chiffres text-[13px] text-texte-doux">{nbATraiter}</span> : undefined}>
          {nbATraiter === 0 ? (
            <EtatVide Icone={Inbox} titre="Tout est à jour" texte="Aucun essai ne finit dans les 3 jours, aucun abonnement à relancer, aucun paiement à vérifier." />
          ) : (
            <ul className="divide-y divide-bordure">
              {essaisFinissant.map((c) => (
                <LigneATraiter key={`e-${c.user_id}`} Icone={CalendarClock} href={`/admin/utilisateurs/${c.user_id}`} titre={c.nom_agence ?? c.email ?? "Compte"} detail={`Essai : fin dans ${pluriel(joursRestants(c.fin!, maintenant), "jour")}`} etat={etatAbonnement(c.statut, c.fin, maintenant)} />
              ))}
              {aRelancer.map((c) => (
                <LigneATraiter key={`r-${c.user_id}`} Icone={AlertCircle} href={`/admin/utilisateurs/${c.user_id}`} titre={c.nom_agence ?? c.email ?? "Compte"} detail={`Expiré ${ilYA(c.fin, maintenant)} · à relancer`} etat="expire" />
              ))}
              {aVerifier.map((p) => (
                <LigneATraiter key={`p-${p.id}`} Icone={Banknote} href="/admin/paiements" titre={`${formaterMontant(p.montant)} · ${p.nom_agence ?? p.email ?? ""}`} detail={`Paiement à vérifier · réf. ${p.reference}`} />
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section titre="Activité récente" className="mt-6">
        {evenements.length === 0 ? (
          <EtatVide Icone={Activity} titre="Aucune activité" texte="Les inscriptions, paiements et actions admin apparaîtront ici." />
        ) : (
          <ol className="divide-y divide-bordure">
            {evenements.map((e, i) => (
              <li key={i}>
                <Link href={e.lien} className="flex min-h-12 items-center gap-3 px-4 py-2.5 hover:bg-surface-2 sm:px-5">
                  <e.Icone size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-or-texte" />
                  <span className="min-w-0 flex-1 truncate">{e.texte}</span>
                  <time dateTime={e.quand} title={formaterDateHeure(e.quand)} className="chiffres shrink-0 text-[13px] text-texte-doux">
                    {ilYA(e.quand, maintenant)}
                  </time>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </>
  );
}

function LigneATraiter({ Icone, href, titre, detail, etat }: { Icone: typeof Users; href: string; titre: string; detail: string; etat?: ReturnType<typeof etatAbonnement> }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-surface-2 sm:px-5">
        <Icone size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-or-texte" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{titre}</span>
          <span className="block truncate text-[13px] text-texte-doux">{detail}</span>
        </span>
        {etat ? <BadgeEtat etat={etat} /> : null}
      </Link>
    </li>
  );
}

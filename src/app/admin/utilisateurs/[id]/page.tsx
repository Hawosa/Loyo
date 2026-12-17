import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Banknote, Building2, KeyRound, MessageCircle, ScrollText, Users } from "lucide-react";
import { titreAdmin, lireComptes, lireJournal, lirePaiements, lirePlans } from "@/lib/admin";
import { derniereVue, etatAbonnement, LIBELLES_ACTION, LIBELLES_FOURNISSEUR, LIBELLES_STATUT_PAIEMENT } from "@/lib/abonnement";
import { formaterDateHeure, formaterDateLongue, formaterMontant, formaterTelephone, ilYA, joursRestants, lienWhatsApp , instant } from "@/lib/format";
import { bouton, carte } from "@/components/ui/classes";
import { BadgeEtat, BadgeNeutre, EnTete, EtatVide, Section } from "../../_composants/ui";
import { ActionsAbonnement } from "../../_composants/actions-abonnement";
import { detailsJournal } from "../../_composants/details-journal";

export const generateMetadata = titreAdmin("Fiche client");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PageFicheClient({ params }: PageProps<"/admin/utilisateurs/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [comptes, paiements, journal, plans] = await Promise.all([lireComptes(), lirePaiements(), lireJournal(), lirePlans()]);
  const c = comptes.find((x) => x.user_id === id);
  if (!c) notFound();

  const maintenant = instant();
  const etat = etatAbonnement(c.statut, c.fin, maintenant);
  const vu = derniereVue(c.derniere_connexion, c.derniere_activite);
  const sesPaiements = paiements.filter((p) => p.user_id === id);
  const sonJournal = journal.filter((j) => j.cible === id);
  const nom = c.nom_agence ?? c.email ?? "ce compte";
  const restants = c.fin ? joursRestants(c.fin, maintenant) : null;
  const totalPaye = sesPaiements.filter((p) => p.statut === "valide").reduce((s, p) => s + p.montant, 0);

  return (
    <>
      <Link href="/admin/utilisateurs" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-texte-doux hover:text-texte">
        <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        Utilisateurs
      </Link>
      <EnTete
        surtitre="Fiche client"
        titre={c.nom_agence ?? "Sans nom d'agence"}
        sousTitre={
          <span className="inline-flex flex-wrap items-center gap-2">
            <BadgeEtat etat={etat} />
            {c.est_admin ? <BadgeNeutre>Admin</BadgeNeutre> : null}
            <span>{c.email}</span>
          </span>
        }
        actions={
          c.telephone ? (
            <a href={lienWhatsApp(c.telephone, `Bonjour ${c.nom_agence ?? ""}, `)} target="_blank" rel="noopener noreferrer" className={bouton.secondaire}>
              <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
              Écrire sur WhatsApp
            </a>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Section titre="Identité">
          <dl className="divide-y divide-bordure">
            <Ligne terme="Agence" valeur={c.nom_agence ?? "Non renseignée"} />
            <Ligne terme="E-mail" valeur={c.email ?? "—"} />
            <Ligne terme="Téléphone" valeur={c.telephone ? formaterTelephone(c.telephone) : "Non renseigné"} />
            <Ligne terme="Inscription" valeur={formaterDateHeure(c.inscrit_le)} />
            <Ligne terme="Dernière connexion" valeur={c.derniere_connexion ? `${ilYA(c.derniere_connexion, maintenant)} · ${formaterDateHeure(c.derniere_connexion)}` : "Jamais connecté"} />
            <Ligne terme="Dernière activité" valeur={vu ? ilYA(vu, maintenant) : "Aucune"} />
          </dl>
        </Section>

        <Section titre="Abonnement">
          <dl className="divide-y divide-bordure">
            <Ligne terme="État" valeur={<BadgeEtat etat={etat} />} />
            <Ligne terme="Plan" valeur={c.plan_nom ? `${c.plan_nom}${c.prix_mensuel ? ` · ${formaterMontant(c.prix_mensuel)} / mois` : ""}` : "Aucun"} />
            <Ligne terme="Début" valeur={c.debut ? formaterDateLongue(c.debut) : "—"} />
            <Ligne
              terme="Fin"
              valeur={
                c.fin
                  ? `${formaterDateLongue(c.fin)}${restants !== null ? (restants > 0 ? ` · dans ${restants} j` : ` · terminé ${ilYA(c.fin, maintenant)}`) : ""}`
                  : "—"
              }
            />
            <Ligne terme="Total payé" valeur={formaterMontant(totalPaye)} />
          </dl>
          <div className="border-t border-bordure p-4 sm:px-5">
            <ActionsAbonnement userId={c.user_id} nom={nom} planId={c.plan_id} plans={plans.map((p) => ({ id: p.id, nom: p.nom, prix: p.prix_mensuel }))} />
          </div>
        </Section>
      </div>

      <dl className={`${carte} mt-6 grid grid-cols-3 gap-px overflow-hidden bg-bordure`}>
        <Usage Icone={Building2} titre="Biens" valeur={c.nb_biens} />
        <Usage Icone={Users} titre="Locataires" valeur={c.nb_locataires} />
        <Usage Icone={KeyRound} titre="Baux actifs" valeur={c.nb_baux_actifs} />
      </dl>

      <Section titre="Paiements" className="mt-6">
        {sesPaiements.length === 0 ? (
          <EtatVide Icone={Banknote} titre="Aucun paiement" texte="Quand ce client vous paie, utilisez « Activer 30 jours » avec la référence du paiement." />
        ) : (
          <ul className="divide-y divide-bordure">
            {sesPaiements.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 sm:px-5">
                <span className="chiffres font-medium">{formaterMontant(p.montant)}</span>
                <span className="text-texte-doux">{LIBELLES_FOURNISSEUR[p.fournisseur] ?? p.fournisseur} · réf. {p.reference}</span>
                <span className="chiffres text-[13px] text-texte-doux">{formaterDateHeure(p.cree_le)}</span>
                <span className="ml-auto">
                  <BadgeNeutre ton={p.statut === "valide" ? "succes" : p.statut === "a_verifier" ? "alerte" : "neutre"}>{LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}</BadgeNeutre>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section titre="Journal des actions admin" className="mt-6">
        {sonJournal.length === 0 ? (
          <EtatVide Icone={ScrollText} titre="Aucune action sur ce compte" texte="Chaque activation, prolongation, changement de plan ou suspension sera notée ici." />
        ) : (
          <ul className="divide-y divide-bordure">
            {sonJournal.map((j) => (
              <li key={j.id} className="px-4 py-3 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium">{LIBELLES_ACTION[j.action] ?? j.action}</span>
                  <span className="chiffres text-[13px] text-texte-doux">{formaterDateHeure(j.created_at)}</span>
                </div>
                <p className="mt-0.5 text-[13px] text-texte-doux">{detailsJournal(j.action, j.details)} · par {j.admin_email ?? "admin supprimé"}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function Ligne({ terme, valeur }: { terme: string; valeur: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5 sm:px-5">
      <dt className="text-texte-doux">{terme}</dt>
      <dd className="chiffres min-w-0 text-right break-words">{valeur}</dd>
    </div>
  );
}

function Usage({ Icone, titre, valeur }: { Icone: typeof Users; titre: string; valeur: number }) {
  return (
    <div className="bg-surface p-4 sm:px-5">
      <dt className="flex items-center gap-2 text-[13px] text-texte-doux">
        <Icone size={18} strokeWidth={1.75} aria-hidden="true" className="text-or-texte" />
        {titre}
      </dt>
      <dd className="chiffres mt-1.5 font-serif text-2xl font-medium">{valeur}</dd>
    </div>
  );
}

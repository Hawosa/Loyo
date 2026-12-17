import Link from "next/link";
import { WalletCards } from "lucide-react";
import { titreAdmin, lireComptes, lirePlans } from "@/lib/admin";
import { estPayant, ETATS, etatAbonnement, LIBELLES_ETAT, type Etat } from "@/lib/abonnement";
import { formaterDateLongue, formaterMontant, joursRestants , instant } from "@/lib/format";
import { carte } from "@/components/ui/classes";
import { BadgeEtat, EnTete, EtatVide } from "../_composants/ui";
import { ActionsAbonnement } from "../_composants/actions-abonnement";

export const generateMetadata = titreAdmin("Abonnements");

export default async function PageAbonnements({ searchParams }: PageProps<"/admin/abonnements">) {
  const p = await searchParams;
  const filtre = (ETATS as readonly string[]).includes(String(p.etat)) ? (String(p.etat) as Etat) : null;
  const [comptes, plans] = await Promise.all([lireComptes(), lirePlans()]);
  const maintenant = instant();
  const tous = comptes.map((c) => ({ ...c, etat: etatAbonnement(c.statut, c.fin, maintenant) }));
  const compteurs = Object.fromEntries(ETATS.map((e) => [e, tous.filter((c) => c.etat === e).length])) as Record<Etat, number>;
  const liste = (filtre ? tous.filter((c) => c.etat === filtre) : tous).sort(
    (a, b) => ETATS.indexOf(a.etat) - ETATS.indexOf(b.etat) || (a.fin ?? "").localeCompare(b.fin ?? ""),
  );
  const payants = tous.filter((c) => estPayant(c.statut, c.fin, c.prix_mensuel, maintenant));
  const mrr = payants.reduce((s, c) => s + (c.prix_mensuel ?? 0), 0);
  const optionsPlans = plans.map((x) => ({ id: x.id, nom: x.nom, prix: x.prix_mensuel }));

  return (
    <>
      <EnTete
        surtitre="Admin"
        titre="Abonnements"
        sousTitre={
          <>
            Revenu mensuel récurrent <strong className="font-medium text-texte">estimé</strong> :{" "}
            <span className="chiffres font-medium text-texte">{formaterMontant(mrr)}</span> ({payants.length} abonné{payants.length > 1 ? "s" : ""} payant{payants.length > 1 ? "s" : ""} × prix du plan).
          </>
        }
      />

      <nav aria-label="Filtrer par état" className={`${carte} mb-5 grid grid-cols-3 gap-px overflow-hidden bg-bordure sm:grid-cols-6`}>
        <Compteur href="/admin/abonnements" libelle="Tous" n={tous.length} actif={!filtre} />
        {ETATS.map((e) => (
          <Compteur key={e} href={`/admin/abonnements?etat=${e}`} libelle={LIBELLES_ETAT[e]} n={compteurs[e]} actif={filtre === e} />
        ))}
      </nav>

      <div className={carte}>
        {liste.length === 0 ? (
          <EtatVide
            Icone={WalletCards}
            titre={filtre ? `Aucun abonnement « ${LIBELLES_ETAT[filtre]} »` : "Aucun abonnement"}
            texte={filtre ? "Rien dans cet état pour le moment." : "Chaque nouvel inscrit reçoit un essai de 7 jours, il apparaîtra ici."}
            action={filtre ? { href: "/admin/abonnements", libelle: "Voir tous les abonnements" } : undefined}
          />
        ) : (
          <ul className="divide-y divide-bordure">
            {liste.map((c) => {
              const r = c.fin ? joursRestants(c.fin, maintenant) : null;
              return (
                <li key={c.user_id} className="px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/admin/utilisateurs/${c.user_id}`} className="font-medium text-accent underline-offset-4 hover:underline">
                        {c.nom_agence ?? c.email ?? "Compte"}
                      </Link>
                      <p className="chiffres mt-0.5 text-[13px] text-texte-doux">
                        {c.plan_nom ?? "Sans plan"}
                        {c.prix_mensuel ? ` · ${formaterMontant(c.prix_mensuel)} / mois` : ""}
                        {c.fin ? ` · fin le ${formaterDateLongue(c.fin)}${r !== null && r > 0 ? ` (dans ${r} j)` : ""}` : ""}
                      </p>
                    </div>
                    <BadgeEtat etat={c.etat} />
                  </div>
                  <details className="group mt-3">
                    <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-md text-sm font-medium text-accent underline-offset-4 hover:underline">
                      Actions
                      <span aria-hidden="true" className="ml-1.5 transition-transform group-open:rotate-90">›</span>
                    </summary>
                    <div className="pt-2">
                      <ActionsAbonnement userId={c.user_id} nom={c.nom_agence ?? c.email ?? "ce compte"} planId={c.plan_id} plans={optionsPlans} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

function Compteur({ href, libelle, n, actif }: { href: string; libelle: string; n: number; actif: boolean }) {
  return (
    <Link href={href} aria-current={actif ? "page" : undefined} className={`block px-3 py-3 sm:px-4 ${actif ? "bg-accent-doux" : "bg-surface hover:bg-surface-2"}`}>
      <span className={`block text-[12px] ${actif ? "font-medium text-accent" : "text-texte-doux"}`}>{libelle}</span>
      <span className="chiffres mt-1 block font-serif text-xl font-medium">{n}</span>
    </Link>
  );
}

import Link from "next/link";
import { Banknote } from "lucide-react";
import { titreAdmin, lirePaiements } from "@/lib/admin";
import { LIBELLES_FOURNISSEUR, LIBELLES_STATUT_PAIEMENT } from "@/lib/abonnement";
import { formaterDateHeure, formaterMontant, nomDuMois } from "@/lib/format";
import { carte } from "@/components/ui/classes";
import { BadgeNeutre, CarteChiffre, EnTete, EtatVide } from "../_composants/ui";

export const generateMetadata = titreAdmin("Paiements");

const ton = (s: string) => (s === "valide" ? "succes" : s === "a_verifier" ? "alerte" : "neutre") as "succes" | "alerte" | "neutre";

export default async function PagePaiements() {
  const paiements = await lirePaiements();
  const d = new Date();
  const ceMois = d.toISOString().slice(0, 7);
  const avant = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
  const total = (m: string) => paiements.filter((p) => p.statut === "valide" && p.cree_le.slice(0, 7) === m).reduce((s, p) => s + p.montant, 0);

  return (
    <>
      <EnTete surtitre="Admin" titre="Paiements" sousTitre="Les paiements d'abonnement reçus de vos clients. Montants validés seulement dans les totaux." />

      <dl className={`${carte} mb-6 grid grid-cols-2 gap-px overflow-hidden bg-bordure`}>
        <CarteChiffre Icone={Banknote} titre={`Total de ${nomDuMois(`${ceMois}-01`)}`} valeur={formaterMontant(total(ceMois))} note="Mois en cours" />
        <CarteChiffre Icone={Banknote} titre={`Total de ${nomDuMois(`${avant}-01`)}`} valeur={formaterMontant(total(avant))} note="Mois précédent" />
      </dl>

      <div className={carte}>
        {paiements.length === 0 ? (
          <EtatVide
            Icone={Banknote}
            titre="Aucun paiement enregistré"
            texte="Quand un client vous paie (Wave, Orange Money, espèces), ouvrez sa fiche et cliquez « Activer 30 jours » avec la référence du paiement."
            action={{ href: "/admin/utilisateurs", libelle: "Ouvrir la liste des clients" }}
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-bordure text-[12px] tracking-wide text-texte-doux uppercase">
                    <th scope="col" className="px-5 py-3 font-medium">Date</th>
                    <th scope="col" className="px-3 py-3 font-medium">Client</th>
                    <th scope="col" className="px-3 py-3 text-right font-medium">Montant</th>
                    <th scope="col" className="px-3 py-3 font-medium">Devise</th>
                    <th scope="col" className="px-3 py-3 font-medium">Fournisseur</th>
                    <th scope="col" className="px-3 py-3 font-medium">Référence</th>
                    <th scope="col" className="px-5 py-3 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordure">
                  {paiements.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-2">
                      <td className="chiffres px-5 py-3 whitespace-nowrap">{formaterDateHeure(p.cree_le)}</td>
                      <td className="px-3 py-3">
                        <Link href={`/admin/utilisateurs/${p.user_id}`} className="font-medium text-accent underline-offset-4 hover:underline">{p.nom_agence ?? p.email ?? "Compte"}</Link>
                      </td>
                      <td className="chiffres px-3 py-3 text-right font-medium whitespace-nowrap">{formaterMontant(p.montant, false)}</td>
                      <td className="px-3 py-3">FCFA</td>
                      <td className="px-3 py-3">{LIBELLES_FOURNISSEUR[p.fournisseur] ?? p.fournisseur}</td>
                      <td className="chiffres px-3 py-3">{p.reference}</td>
                      <td className="px-5 py-3"><BadgeNeutre ton={ton(p.statut)}>{LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}</BadgeNeutre></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-bordure md:hidden">
              {paiements.map((p) => (
                <li key={p.id} className="px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/utilisateurs/${p.user_id}`} className="min-w-0 truncate font-medium text-accent">{p.nom_agence ?? p.email ?? "Compte"}</Link>
                    <span className="chiffres shrink-0 font-medium">{formaterMontant(p.montant)}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-texte-doux">
                    <span className="chiffres">{formaterDateHeure(p.cree_le)} · {LIBELLES_FOURNISSEUR[p.fournisseur] ?? p.fournisseur} · réf. {p.reference}</span>
                    <BadgeNeutre ton={ton(p.statut)}>{LIBELLES_STATUT_PAIEMENT[p.statut] ?? p.statut}</BadgeNeutre>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}

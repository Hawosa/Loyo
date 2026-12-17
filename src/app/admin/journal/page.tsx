import Link from "next/link";
import { ScrollText, Search } from "lucide-react";
import { titreAdmin, lireJournal } from "@/lib/admin";
import { LIBELLES_ACTION } from "@/lib/abonnement";
import { formaterDateHeure } from "@/lib/format";
import { bouton, carte, champ } from "@/components/ui/classes";
import { EnTete, EtatVide } from "../_composants/ui";
import { detailsJournal } from "../_composants/details-journal";

export const generateMetadata = titreAdmin("Journal");

export default async function PageJournal({ searchParams }: PageProps<"/admin/journal">) {
  const p = await searchParams;
  const action = Object.keys(LIBELLES_ACTION).includes(String(p.action)) ? String(p.action) : "";
  const q = (Array.isArray(p.q) ? p.q[0] : p.q ?? "").trim().slice(0, 80);
  const journal = await lireJournal();
  const ql = q.toLowerCase();
  const liste = journal.filter(
    (j) =>
      (!action || j.action === action) &&
      (!ql || [j.cible_nom, j.cible_email, j.admin_email, JSON.stringify(j.details)].some((t) => (t ?? "").toLowerCase().includes(ql))),
  );
  const filtreActif = Boolean(action || q);

  return (
    <>
      <EnTete surtitre="Admin" titre="Journal" sousTitre="Chaque action d'un admin, notée automatiquement. Rien ne s'efface." />

      <form method="get" className={`${carte} mb-5 grid gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-end`}>
        <div>
          <label htmlFor="q" className="mb-1 block text-[13px] font-medium">Rechercher</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Client, e-mail, référence" className={champ} />
        </div>
        <div>
          <label htmlFor="action" className="mb-1 block text-[13px] font-medium">Action</label>
          <select id="action" name="action" defaultValue={action} className={champ}>
            <option value="">Toutes</option>
            {Object.entries(LIBELLES_ACTION).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className={`${bouton.principal} flex-1 sm:flex-none`}>Filtrer</button>
          {filtreActif ? <Link href="/admin/journal" className={bouton.discret}>Effacer</Link> : null}
        </div>
      </form>

      <div className={carte}>
        {liste.length === 0 ? (
          filtreActif ? (
            <EtatVide Icone={Search} titre="Aucune action ne correspond" texte="Essayez un autre mot ou une autre action." action={{ href: "/admin/journal", libelle: "Voir tout le journal" }} />
          ) : (
            <EtatVide Icone={ScrollText} titre="Le journal est vide" texte="Votre première activation, prolongation, changement de plan ou suspension apparaîtra ici." action={{ href: "/admin/utilisateurs", libelle: "Ouvrir la liste des clients" }} />
          )
        ) : (
          <ol className="divide-y divide-bordure">
            {liste.map((j) => (
              <li key={j.id} className="px-4 py-3.5 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p>
                    <span className="font-medium">{LIBELLES_ACTION[j.action] ?? j.action}</span>
                    <span className="text-texte-doux"> · </span>
                    {j.cible ? (
                      <Link href={`/admin/utilisateurs/${j.cible}`} className="text-accent underline-offset-4 hover:underline">{j.cible_nom ?? j.cible_email ?? "Compte"}</Link>
                    ) : (
                      <span className="text-texte-doux">compte supprimé</span>
                    )}
                  </p>
                  <time dateTime={j.created_at} className="chiffres text-[13px] text-texte-doux">{formaterDateHeure(j.created_at)}</time>
                </div>
                <p className="mt-1 text-[13px] text-texte-doux">{detailsJournal(j.action, j.details)} · par {j.admin_email ?? "admin supprimé"}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}

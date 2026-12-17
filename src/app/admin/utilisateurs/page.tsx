import Link from "next/link";
import { Download, Search, Users } from "lucide-react";
import { titreAdmin, lireComptes, lirePlans } from "@/lib/admin";
import { ETATS, LIBELLES_ETAT } from "@/lib/abonnement";
import { formaterDateLongue, formaterTelephone, ilYA , instant } from "@/lib/format";
import { bouton, carte, champ } from "@/components/ui/classes";
import { BadgeEtat, EnTete, EtatVide, Pagination } from "../_composants/ui";
import { filtrer, lireFiltres, PAR_PAGE, TRIS, versParams } from "./filtres";

export const generateMetadata = titreAdmin("Utilisateurs");

export default async function PageUtilisateurs({ searchParams }: PageProps<"/admin/utilisateurs">) {
  const f = lireFiltres(await searchParams);
  const [comptes, plans] = await Promise.all([lireComptes(), lirePlans()]);
  const maintenant = instant();
  const liste = filtrer(comptes, f, maintenant);
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  const page = Math.min(f.page, pages);
  const visibles = liste.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const filtreActif = Boolean(f.q || f.etat || f.plan);
  const qs = versParams({ ...f, page: 1 });

  return (
    <>
      <EnTete
        surtitre="Admin"
        titre="Utilisateurs"
        sousTitre={`${liste.length} compte${liste.length > 1 ? "s" : ""}${filtreActif ? ` sur ${comptes.length}` : ""}.`}
        actions={
          <a href={`/admin/utilisateurs/export${qs ? `?${qs}` : ""}`} className={bouton.secondaire}>
            <Download size={18} strokeWidth={1.75} aria-hidden="true" />
            Exporter en CSV
          </a>
        }
      />

      <form method="get" className={`${carte} mb-5 grid grid-cols-2 gap-3 p-4 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto] lg:items-end`}>
        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="q" className="mb-1 block text-[13px] font-medium">Rechercher</label>
          <div className="relative">
            <Search size={18} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-texte-doux" />
            <input id="q" name="q" type="search" defaultValue={f.q} placeholder="Nom, e-mail ou téléphone" className={`${champ} pl-10`} />
          </div>
        </div>
        <div>
          <label htmlFor="etat" className="mb-1 block text-[13px] font-medium">État</label>
          <select id="etat" name="etat" defaultValue={f.etat} className={champ}>
            <option value="">Tous</option>
            {ETATS.map((e) => <option key={e} value={e}>{LIBELLES_ETAT[e]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="plan" className="mb-1 block text-[13px] font-medium">Plan</label>
          <select id="plan" name="plan" defaultValue={f.plan} className={champ}>
            <option value="">Tous</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tri" className="mb-1 block text-[13px] font-medium">Trier par</label>
          <select id="tri" name="tri" defaultValue={f.tri} className={champ}>
            {TRIS.map((t) => <option key={t.id} value={t.id}>{t.libelle}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className={`${bouton.principal} flex-1 lg:flex-none`}>Filtrer</button>
          {filtreActif ? <Link href="/admin/utilisateurs" className={bouton.discret}>Effacer</Link> : null}
        </div>
      </form>

      <div className={carte}>
        {visibles.length === 0 ? (
          filtreActif ? (
            <EtatVide Icone={Search} titre="Aucun compte ne correspond" texte="Essayez un autre mot, ou retirez un filtre." action={{ href: "/admin/utilisateurs", libelle: "Voir tous les comptes" }} />
          ) : (
            <EtatVide Icone={Users} titre="Aucun inscrit pour l'instant" texte="Les agences qui créent un compte sur le site apparaîtront ici." />
          )
        ) : (
          <>
            {/* Ordinateur : tableau */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-bordure text-[12px] tracking-wide text-texte-doux uppercase">
                    <th scope="col" className="px-5 py-3 font-medium">Client</th>
                    <th scope="col" className="px-3 py-3 font-medium">Téléphone</th>
                    <th scope="col" className="px-3 py-3 font-medium">Inscription</th>
                    <th scope="col" className="px-3 py-3 font-medium">Dernière connexion</th>
                    <th scope="col" className="px-3 py-3 font-medium">Plan</th>
                    <th scope="col" className="px-5 py-3 font-medium">Abonnement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordure">
                  {visibles.map((c) => (
                    <tr key={c.user_id} className="hover:bg-surface-2">
                      <td className="px-5 py-3">
                        <Link href={`/admin/utilisateurs/${c.user_id}`} className="font-medium text-accent underline-offset-4 hover:underline">
                          {c.nom_agence ?? "Sans nom d'agence"}
                        </Link>
                        <p className="text-[13px] text-texte-doux">{c.email}</p>
                      </td>
                      <td className="chiffres px-3 py-3 whitespace-nowrap">{c.telephone ? formaterTelephone(c.telephone) : <span className="text-texte-doux">—</span>}</td>
                      <td className="chiffres px-3 py-3 whitespace-nowrap">{formaterDateLongue(c.inscrit_le)}</td>
                      <td className="chiffres px-3 py-3 whitespace-nowrap">{c.vu ? ilYA(c.vu, maintenant) : <span className="text-texte-doux">Jamais</span>}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{c.plan_nom ?? "—"}</td>
                      <td className="px-5 py-3"><BadgeEtat etat={c.etat} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Téléphone : cartes */}
            <ul className="divide-y divide-bordure md:hidden">
              {visibles.map((c) => (
                <li key={c.user_id}>
                  <Link href={`/admin/utilisateurs/${c.user_id}`} className="block px-4 py-3.5 hover:bg-surface-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-accent">{c.nom_agence ?? "Sans nom d'agence"}</p>
                        <p className="truncate text-[13px] text-texte-doux">{c.email}</p>
                      </div>
                      <BadgeEtat etat={c.etat} />
                    </div>
                    <dl className="chiffres mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                      <dt className="text-texte-doux">Plan</dt>
                      <dd className="text-right">{c.plan_nom ?? "—"}</dd>
                      <dt className="text-texte-doux">Inscription</dt>
                      <dd className="text-right">{formaterDateLongue(c.inscrit_le)}</dd>
                      <dt className="text-texte-doux">Dernière connexion</dt>
                      <dd className="text-right">{c.vu ? ilYA(c.vu, maintenant) : "Jamais"}</dd>
                      {c.telephone ? (
                        <>
                          <dt className="text-texte-doux">Téléphone</dt>
                          <dd className="text-right">{formaterTelephone(c.telephone)}</dd>
                        </>
                      ) : null}
                    </dl>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={page} pages={pages} lien={(p) => `/admin/utilisateurs?${versParams({ ...f, page: p })}`} />
          </>
        )}
      </div>
    </>
  );
}

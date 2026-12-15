import type { Metadata } from "next";
import Link from "next/link";
import { lireProfil } from "@/lib/auth";
import { planDe } from "@/config/site";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { bouton, carte } from "@/components/ui/classes";
import { aujourdhui, formaterMontant } from "@/lib/format";
import { liensPhotos } from "@/lib/photos";
import { EnTete } from "../_composants/en-tete";
import { LIBELLES_TYPE } from "../_composants/champs-bien";

export const metadata: Metadata = { title: "Biens" };

export default async function PageBiens() {
  const { supabase, plan } = await lireProfil();
  const mois = `${aujourdhui().slice(0, 7)}-01`;
  await supabase.rpc("generer_echeances", { p_mois: mois });

  const [{ data: biens }, { data: baux }, { data: echeances }, { data: couvertures }] = await Promise.all([
    supabase.from("biens").select("id, nom, quartier, type, proprietaires(nom_complet)").order("nom"),
    supabase.from("baux").select("bien_id, loyer_mensuel, locataires(nom_complet)").is("fin", null),
    supabase.from("vue_echeances").select("bien_id, statut").eq("mois", mois),
    supabase.from("photos_biens").select("bien_id, chemin").eq("principale", true),
  ]);
  const liens = await liensPhotos(supabase, (couvertures ?? []).map((c) => c.chemin));
  const vignetteDe = new Map((couvertures ?? []).map((c) => [c.bien_id, liens.get(c.chemin)]));
  const bailDe = new Map((baux ?? []).map((b) => [b.bien_id, b]));
  const statutDe = new Map((echeances ?? []).map((e) => [e.bien_id, e.statut]));
  const p = planDe(plan);
  const nb = biens?.length ?? 0;

  return (
    <>
      <EnTete
        titre="Biens"
        sousTitre={`${nb} bien${nb > 1 ? "s" : ""} sur ${p.limiteBiens} dans le plan ${p.nom}`}
        actions={
          <Link href="/tableau-de-bord/biens/nouveau" className={bouton.principal}>
            Ajouter un bien
          </Link>
        }
      />
      {nb ? (
        <div className={carte}>
          <table className="w-full text-sm">
            <thead className="hidden border-b border-bordure text-left text-texte-doux md:table-header-group">
              <tr>
                <th className="px-5 py-3 font-medium">Bien</th>
                <th className="px-3 py-3 font-medium">Propriétaire</th>
                <th className="px-3 py-3 font-medium">Locataire</th>
                <th className="px-3 py-3 text-right font-medium">Loyer</th>
                <th className="px-5 py-3 font-medium">Ce mois-ci</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bordure">
              {biens!.map((b) => {
                const bail = bailDe.get(b.id);
                return (
                  <tr key={b.id} className="block px-4 py-3 hover:bg-surface-2 md:table-row md:px-0 md:py-0">
                    <td className="block md:table-cell md:px-5 md:py-3">
                      <div className="flex items-center gap-3">
                        <Vignette url={vignetteDe.get(b.id)} nom={b.nom} />
                        <div className="min-w-0">
                          <Link href={`/tableau-de-bord/biens/${b.id}`} className="font-medium hover:underline">
                            {b.nom}
                          </Link>
                          <p className="text-texte-doux">
                            {LIBELLES_TYPE[b.type] ?? b.type}
                            {b.quartier ? ` · ${b.quartier}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="block text-texte-doux md:table-cell md:px-3 md:py-3 md:text-texte">
                      <span className="md:hidden">Propriétaire : </span>
                      {b.proprietaires?.nom_complet}
                    </td>
                    <td className="block md:table-cell md:px-3 md:py-3">
                      {bail ? bail.locataires?.nom_complet : <span className="text-texte-doux">Vacant</span>}
                    </td>
                    <td className="chiffres block md:table-cell md:px-3 md:py-3 md:text-right">
                      {bail ? formaterMontant(bail.loyer_mensuel) : "—"}
                    </td>
                    <td className="mt-1 block md:mt-0 md:table-cell md:px-5 md:py-3">
                      {bail ? <BadgeStatut statut={statutDe.get(b.id) ?? "a_venir"} /> : <BadgeStatut statut="vacant" />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={`${carte} px-6 py-12 text-center`}>
          <p className="text-texte-doux">Aucun bien pour l&apos;instant.</p>
          <Link href="/tableau-de-bord/biens/nouveau" className={`${bouton.principal} mt-4`}>
            Ajouter mon premier bien
          </Link>
        </div>
      )}
    </>
  );
}

/** Petite photo de couverture du bien ; un cadre discret s'il n'y en a pas encore. */
function Vignette({ url, nom }: { url?: string; nom: string }) {
  if (!url) {
    return (
      <span
        aria-hidden="true"
        className="flex h-12 w-16 shrink-0 items-center justify-center rounded-sm border border-bordure bg-surface-2 text-texte-doux"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 10.5 12 4l9 6.5M5 9.5V20h14V9.5" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire, pas d'optimisation
    <img src={url} alt={`Photo de ${nom}`} loading="lazy" className="h-12 w-16 shrink-0 rounded-sm border border-bordure object-cover" />
  );
}

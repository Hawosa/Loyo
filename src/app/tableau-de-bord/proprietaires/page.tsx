import type { Metadata } from "next";
import Link from "next/link";
import { exigerUtilisateur } from "@/lib/auth";
import { carte } from "@/components/ui/classes";
import { BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { EnTete } from "../_composants/en-tete";
import { ChampsProprietaire } from "../_composants/champs-proprietaire";
import { creerProprietaire } from "../_actions/proprietaires";

export const metadata: Metadata = { title: "Propriétaires" };

export default async function PageProprietaires() {
  const { supabase } = await exigerUtilisateur();
  const { data: proprietaires } = await supabase
    .from("proprietaires")
    .select("id, nom_complet, pays, biens(count)")
    .order("nom_complet");

  return (
    <>
      <EnTete titre="Propriétaires" sousTitre="Partage à chacun un rapport mensuel, sans qu'il ait besoin de compte." />
      <details className={`${carte} mb-4 p-5`} open={!proprietaires?.length}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Ajouter un propriétaire</summary>
        <Formulaire action={creerProprietaire} reinitialiser className="mt-3 grid max-w-2xl gap-4 sm:grid-cols-2">
          <ChampsProprietaire />
          <div>
            <BoutonEnvoi>Ajouter</BoutonEnvoi>
          </div>
        </Formulaire>
      </details>
      {proprietaires?.length ? (
        <ul className={`${carte} divide-y divide-bordure`}>
          {proprietaires.map((p) => {
            const nb = p.biens?.[0]?.count ?? 0;
            return (
              <li key={p.id}>
                <Link href={`/tableau-de-bord/proprietaires/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-surface-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.nom_complet}</p>
                    <p className="text-sm text-texte-doux">{p.pays ?? "Pays non renseigné"}</p>
                  </div>
                  <p className="shrink-0 whitespace-nowrap text-sm text-texte-doux">
                    {nb} bien{nb > 1 ? "s" : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}

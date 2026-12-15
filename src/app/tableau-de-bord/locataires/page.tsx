import type { Metadata } from "next";
import Link from "next/link";
import { exigerUtilisateur } from "@/lib/auth";
import { carte } from "@/components/ui/classes";
import { BoutonEnvoi, Champ, Formulaire } from "@/components/ui/formulaire";
import { formaterMontant, formaterTelephone } from "@/lib/format";
import { EnTete } from "../_composants/en-tete";
import { creerLocataire } from "../_actions/locataires";

export const metadata: Metadata = { title: "Locataires" };

export default async function PageLocataires() {
  const { supabase } = await exigerUtilisateur();
  const [{ data: locataires }, { data: baux }] = await Promise.all([
    supabase.from("locataires").select("id, nom_complet, telephone").order("nom_complet"),
    supabase.from("baux").select("locataire_id, loyer_mensuel, biens(nom)").is("fin", null),
  ]);
  const bailDe = new Map((baux ?? []).map((b) => [b.locataire_id, b]));

  return (
    <>
      <EnTete titre="Locataires" sousTitre={`${locataires?.length ?? 0} locataire(s)`} />
      <details className={`${carte} mb-4 p-5`} open={!locataires?.length}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Ajouter un locataire</summary>
        <Formulaire action={creerLocataire} reinitialiser className="mt-3 grid gap-4 sm:grid-cols-3 sm:items-start">
          <Champ nom="nom_complet" libelle="Nom complet" placeholder="Ex. Mariama Sow" requis />
          <Champ nom="telephone" libelle="Téléphone WhatsApp" type="tel" placeholder="77 123 45 67" requis aide="Numéro sénégalais : +221 ajouté automatiquement. Autre pays : commencez par +." />
          <div className="sm:pt-7">
            <BoutonEnvoi className="w-full">Ajouter</BoutonEnvoi>
          </div>
        </Formulaire>
      </details>
      {locataires?.length ? (
        <ul className={`${carte} divide-y divide-bordure`}>
          {locataires.map((l) => {
            const bail = bailDe.get(l.id);
            return (
              <li key={l.id}>
                <Link href={`/tableau-de-bord/locataires/${l.id}`} className="flex flex-col gap-1 px-5 py-3 hover:bg-surface-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{l.nom_complet}</p>
                    <p className="whitespace-nowrap text-sm text-texte-doux">{formaterTelephone(l.telephone)}</p>
                  </div>
                  <div className="flex min-w-0 items-baseline justify-between gap-3 text-sm sm:block sm:max-w-[50%] sm:text-right">
                    {bail ? (
                      <>
                        <p className="truncate">{bail.biens?.nom}</p>
                        <p className="chiffres shrink-0 whitespace-nowrap text-texte-doux">{formaterMontant(bail.loyer_mensuel)}</p>
                      </>
                    ) : (
                      <p className="text-texte-doux">Sans bail en cours</p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}

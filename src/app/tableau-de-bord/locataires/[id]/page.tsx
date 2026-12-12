import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import { estUuid } from "@/lib/validation";
import { carte } from "@/components/ui/classes";
import { BoutonEnvoi, Champ, Formulaire } from "@/components/ui/formulaire";
import { formaterDate, formaterMontant, formaterTelephone } from "@/lib/format";
import { EnTete } from "../../_composants/en-tete";
import { ActionConfirmee } from "../../_composants/action-confirmee";
import { modifierLocataire, supprimerLocataire } from "../../_actions/locataires";

export const metadata: Metadata = { title: "Locataire" };

export default async function PageLocataire({ params }: PageProps<"/tableau-de-bord/locataires/[id]">) {
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const { supabase } = await exigerUtilisateur();
  const [{ data: locataire }, { data: baux }] = await Promise.all([
    supabase.from("locataires").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("baux")
      .select("id, loyer_mensuel, debut, fin, biens(id, nom)")
      .eq("locataire_id", id)
      .order("debut", { ascending: false }),
  ]);
  if (!locataire) notFound();

  return (
    <>
      <EnTete
        titre={locataire.nom_complet}
        sousTitre={
          <>
            <Link href="/tableau-de-bord/locataires" className="hover:underline">
              ← Locataires
            </Link>{" "}
            · {formaterTelephone(locataire.telephone)}
          </>
        }
      />
      <section className={`${carte} p-5`}>
        <h2 className="font-semibold">Baux</h2>
        {baux?.length ? (
          <ul className="mt-3 divide-y divide-bordure text-sm">
            {baux.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <Link href={`/tableau-de-bord/biens/${b.biens?.id}`} className="font-medium hover:underline">
                    {b.biens?.nom}
                  </Link>
                  <p className="text-texte-doux">
                    Depuis le {formaterDate(b.debut, true)}
                    {b.fin ? ` · terminé le ${formaterDate(b.fin, true)}` : " · en cours"}
                  </p>
                </div>
                <p className="chiffres">{formaterMontant(b.loyer_mensuel)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-texte-doux">Aucun bail. Mets un bien en location depuis sa fiche.</p>
        )}
      </section>
      <section className={`${carte} mt-4 p-5`}>
        <h2 className="font-semibold">Modifier</h2>
        <Formulaire action={modifierLocataire} className="mt-3 grid max-w-2xl gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={locataire.id} />
          <Champ nom="nom_complet" libelle="Nom complet" defaut={locataire.nom_complet} requis />
          <Champ nom="telephone" libelle="Téléphone WhatsApp" type="tel" defaut={locataire.telephone} requis />
          <div>
            <BoutonEnvoi>Enregistrer</BoutonEnvoi>
          </div>
        </Formulaire>
        <div className="mt-6 border-t border-bordure pt-4">
          <ActionConfirmee
            action={supprimerLocataire}
            champs={{ id: locataire.id }}
            libelle="Supprimer ce locataire"
            confirmation={`Supprimer ${locataire.nom_complet} ?`}
          />
        </div>
      </section>
    </>
  );
}

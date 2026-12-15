import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { lireProfil } from "@/lib/auth";
import { origineSite } from "@/lib/origine";
import { estUuid } from "@/lib/validation";
import { carte } from "@/components/ui/classes";
import { BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { formaterTelephone, lienWhatsApp, prenomDe } from "@/lib/format";
import { EnTete } from "../../_composants/en-tete";
import { ChampsProprietaire } from "../../_composants/champs-proprietaire";
import { ActionConfirmee } from "../../_composants/action-confirmee";
import { LienRapport } from "../../_composants/lien-rapport";
import { modifierProprietaire, regenererLien, supprimerProprietaire } from "../../_actions/proprietaires";

export const metadata: Metadata = { title: "Propriétaire" };

export default async function PageProprietaire({ params }: PageProps<"/tableau-de-bord/proprietaires/[id]">) {
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const { supabase, nomAgence, whatsappAgence } = await lireProfil();
  const [{ data: p }, { data: biens }] = await Promise.all([
    supabase.from("proprietaires").select("*").eq("id", id).maybeSingle(),
    supabase.from("biens").select("id, nom, quartier").eq("proprietaire_id", id).order("nom"),
  ]);
  if (!p) notFound();

  const lien = `${await origineSite()}/rapport/${p.jeton_rapport}`;
  const wa = lienWhatsApp(
    p.telephone,
    `Bonjour ${prenomDe(p.nom_complet)}, voici le suivi des loyers de vos biens, mis à jour en continu : ${lien}${
      whatsappAgence ? ` Pour toute question, écrivez-nous au ${formaterTelephone(whatsappAgence).replace(/\u00a0/g, " ")}.` : ""
    } ${nomAgence}`,
  );

  return (
    <>
      <EnTete
        titre={p.nom_complet}
        sousTitre={
          <>
            <Link href="/tableau-de-bord/proprietaires" className="hover:underline">
              ← Propriétaires
            </Link>
            {[formaterTelephone(p.telephone), p.email, p.pays].filter(Boolean).map((x) => ` · ${x}`)}
          </>
        }
      />

      <section className={`${carte} p-5`}>
        <h2 className="font-semibold">Rapport du propriétaire</h2>
        <p className="mt-1 max-w-xl text-sm text-texte-doux">
          Un lien secret, sans compte, qui montre seulement ses biens et le statut des loyers du mois. Tu peux le
          régénérer à tout moment : l&apos;ancien cesse alors de fonctionner.
        </p>
        <div className="mt-4">
          <LienRapport lien={lien} lienWhatsApp={wa} />
        </div>
        <div className="mt-4 flex flex-wrap items-start gap-2">
          <a href={lien} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            Voir le rapport
          </a>
          <ActionConfirmee
            action={regenererLien}
            champs={{ id: p.id }}
            libelle="Régénérer le lien"
            variante="discret"
            confirmation="L'ancien lien ne fonctionnera plus. Continuer ?"
          />
        </div>
      </section>

      <section className={`${carte} mt-4 p-5`}>
        <h2 className="font-semibold">Ses biens</h2>
        {biens?.length ? (
          <ul className="mt-3 divide-y divide-bordure text-sm">
            {biens.map((b) => (
              <li key={b.id} className="py-2">
                <Link href={`/tableau-de-bord/biens/${b.id}`} className="flex min-h-11 items-center justify-between gap-3 hover:underline">
                  <span className="min-w-0 font-medium">{b.nom}</span>
                  <span className="shrink-0 text-right text-texte-doux">{b.quartier}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-texte-doux">Aucun bien pour ce propriétaire.</p>
        )}
      </section>

      <section className={`${carte} mt-4 p-5`}>
        <h2 className="font-semibold">Modifier</h2>
        <Formulaire action={modifierProprietaire} className="mt-3 grid max-w-2xl gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={p.id} />
          <ChampsProprietaire p={p} />
          <div>
            <BoutonEnvoi>Enregistrer</BoutonEnvoi>
          </div>
        </Formulaire>
        <div className="mt-6 border-t border-bordure pt-4">
          <ActionConfirmee
            action={supprimerProprietaire}
            champs={{ id: p.id }}
            libelle="Supprimer ce propriétaire"
            confirmation={`Supprimer ${p.nom_complet} ?`}
          />
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import { estUuid } from "@/lib/validation";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { carte } from "@/components/ui/classes";
import { BoutonEnvoi, Champ, Formulaire, Selection } from "@/components/ui/formulaire";
import { aujourdhui, formaterDate, formaterMontant, formaterTelephone, nomDuMois } from "@/lib/format";
import { EnTete } from "../../_composants/en-tete";
import { ChampsBien, LIBELLES_TYPE } from "../../_composants/champs-bien";
import { ActionConfirmee } from "../../_composants/action-confirmee";
import { PhotosBien } from "../../_composants/photos-bien";
import { liensPhotos, MAX_PHOTOS_PAR_BIEN } from "@/lib/photos";
import { mettreEnLocation, modifierBien, supprimerBien, terminerBail } from "../../_actions/biens";

export const metadata: Metadata = { title: "Fiche du bien" };

export default async function PageBien({ params }: PageProps<"/tableau-de-bord/biens/[id]">) {
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const { supabase } = await exigerUtilisateur();

  const { data: bien } = await supabase
    .from("biens")
    .select("*, proprietaires(id, nom_complet, telephone, pays)")
    .eq("id", id)
    .maybeSingle();
  if (!bien) notFound();

  const [{ data: bail }, { data: historique }, { data: proprietaires }, { data: locataires }, { data: photos }] = await Promise.all([
    supabase
      .from("baux")
      .select("id, loyer_mensuel, jour_echeance, debut, locataires(id, nom_complet, telephone)")
      .eq("bien_id", id)
      .is("fin", null)
      .maybeSingle(),
    supabase
      .from("vue_echeances")
      .select("id, mois, locataire_nom, montant_du, total_paye, statut")
      .eq("bien_id", id)
      .order("mois", { ascending: false })
      .limit(24),
    supabase.from("proprietaires").select("id, nom_complet").order("nom_complet"),
    supabase.from("locataires").select("id, nom_complet").order("nom_complet"),
    supabase.from("photos_biens").select("id, chemin, principale").eq("bien_id", id).order("cree_le"),
  ]);
  const liens = await liensPhotos(supabase, (photos ?? []).map((p) => p.chemin));
  const photosAffichees = (photos ?? []).flatMap((p) => {
    const url = liens.get(p.chemin);
    return url ? [{ id: p.id, url, principale: p.principale }] : [];
  });
  const auj = aujourdhui();

  return (
    <>
      <EnTete
        titre={bien.nom}
        sousTitre={
          <>
            <Link href="/tableau-de-bord/biens" className="hover:underline">
              ← Biens
            </Link>{" "}
            · {LIBELLES_TYPE[bien.type] ?? bien.type}
            {bien.quartier ? ` · ${bien.quartier}` : ""} · {bien.ville}
          </>
        }
      />

      <PhotosBien bienId={bien.id} nomBien={bien.nom} photos={photosAffichees} max={MAX_PHOTOS_PAR_BIEN} />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${carte} p-5 lg:col-span-2`}>
          <h2 className="font-semibold">Bail en cours</h2>
          {bail ? (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-texte-doux">Locataire</dt>
                  <dd className="font-medium">
                    <Link href={`/tableau-de-bord/locataires/${bail.locataires?.id}`} className="hover:underline">
                      {bail.locataires?.nom_complet}
                    </Link>
                  </dd>
                  <dd className="text-texte-doux">{formaterTelephone(bail.locataires?.telephone)}</dd>
                </div>
                <div>
                  <dt className="text-texte-doux">Loyer</dt>
                  <dd className="chiffres font-medium">{formaterMontant(bail.loyer_mensuel)}</dd>
                </div>
                <div>
                  <dt className="text-texte-doux">Échéance</dt>
                  <dd className="font-medium">le {bail.jour_echeance} du mois</dd>
                </div>
                <div>
                  <dt className="text-texte-doux">Depuis le</dt>
                  <dd className="font-medium">{formaterDate(bail.debut, true)}</dd>
                </div>
              </dl>
              <details className="mt-5 border-t border-bordure pt-4">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-danger">
                  Terminer le bail
                </summary>
                <Formulaire action={terminerBail} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <input type="hidden" name="bail_id" value={bail.id} />
                  <Champ nom="fin" libelle="Date de fin" type="date" defaut={auj} requis />
                  <BoutonEnvoi variante="danger">Terminer le bail</BoutonEnvoi>
                </Formulaire>
              </details>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-texte-doux">Ce bien est vacant. Mets-le en location pour suivre ses loyers.</p>
              <Formulaire action={mettreEnLocation} className="mt-4 space-y-4">
                <input type="hidden" name="bien_id" value={bien.id} />
                <Selection
                  nom="locataire_id"
                  libelle="Locataire"
                  defaut="nouveau"
                  options={[
                    { valeur: "nouveau", libelle: "Nouveau locataire (remplir ci-dessous)" },
                    ...(locataires ?? []).map((l) => ({ valeur: l.id, libelle: l.nom_complet })),
                  ]}
                />
                <div className="grid gap-4 rounded-lg bg-surface-2 p-4 sm:grid-cols-2">
                  <Champ nom="nouveau_nom" libelle="Nom du nouveau locataire" placeholder="Ex. Mariama Sow" />
                  <Champ nom="nouveau_telephone" libelle="Téléphone WhatsApp" type="tel" placeholder="77 123 45 67" />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Champ nom="loyer_mensuel" libelle="Loyer mensuel (FCFA)" inputMode="numeric" placeholder="150000" requis />
                  <Champ nom="jour_echeance" libelle="Jour d'échéance" type="number" min={1} max={28} defaut={5} requis aide="Entre 1 et 28." />
                  <Champ nom="debut" libelle="Début du bail" type="date" defaut={auj} requis />
                </div>
                <BoutonEnvoi>Mettre en location</BoutonEnvoi>
              </Formulaire>
            </>
          )}
        </section>

        <section className={`${carte} p-5`}>
          <h2 className="font-semibold">Propriétaire</h2>
          <p className="mt-3 font-medium">
            <Link href={`/tableau-de-bord/proprietaires/${bien.proprietaires?.id}`} className="hover:underline">
              {bien.proprietaires?.nom_complet}
            </Link>
          </p>
          <p className="text-sm text-texte-doux">
            {[formaterTelephone(bien.proprietaires?.telephone), bien.proprietaires?.pays].filter(Boolean).join(" · ")}
          </p>
          {bien.adresse ? <p className="mt-4 text-sm text-texte-doux">{bien.adresse}</p> : null}
        </section>
      </div>

      <section className={`${carte} mt-4`}>
        <h2 className="px-5 pt-5 font-semibold">Historique des échéances</h2>
        {historique?.length ? (
          <ul className="mt-3 divide-y divide-bordure">
            {historique.map((h) => (
              <li key={h.id} className="px-5 py-3 text-sm sm:flex sm:items-center sm:justify-between sm:gap-3">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium capitalize">{nomDuMois(h.mois!)}</p>
                    <p className="truncate text-texte-doux">{h.locataire_nom}</p>
                  </div>
                  <span className="shrink-0 sm:hidden">
                    <BadgeStatut statut={h.statut} />
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3 sm:mt-0 sm:shrink-0">
                  <p className="chiffres sm:text-right">
                    {formaterMontant(h.total_paye)} <span className="text-texte-doux">/ {formaterMontant(h.montant_du)}</span>
                  </p>
                  <span className="hidden sm:inline-flex">
                    <BadgeStatut statut={h.statut} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 pb-5 pt-2 text-sm text-texte-doux">Pas encore d&apos;échéance pour ce bien.</p>
        )}
      </section>

      <details className={`${carte} mt-4 p-5`}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Modifier le bien</summary>
        <Formulaire action={modifierBien} className="mt-4 max-w-2xl space-y-4">
          <input type="hidden" name="id" value={bien.id} />
          <ChampsBien proprietaires={proprietaires ?? []} bien={bien} />
          <BoutonEnvoi>Enregistrer</BoutonEnvoi>
        </Formulaire>
        <div className="mt-6 border-t border-bordure pt-4">
          <ActionConfirmee
            action={supprimerBien}
            champs={{ id: bien.id }}
            libelle="Supprimer ce bien"
            confirmation={`Supprimer « ${bien.nom} » et tout son historique ? Cette action est définitive.`}
          />
        </div>
      </details>
    </>
  );
}

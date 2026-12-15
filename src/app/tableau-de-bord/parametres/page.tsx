import type { Metadata } from "next";
import { lireProfil } from "@/lib/auth";
import { carte } from "@/components/ui/classes";
import { BoutonEnvoi, Champ, Formulaire } from "@/components/ui/formulaire";
import { formaterTelephone, lienWhatsApp, messageRelance } from "@/lib/format";
import { EnTete } from "../_composants/en-tete";
import { enregistrerParametres } from "../_actions/parametres";

export const metadata: Metadata = { title: "Paramètres" };

export default async function PageParametres() {
  const { nomAgence, nomAgenceSaisi, whatsappAgence } = await lireProfil();
  const exemple = messageRelance({
    prenom: "Mamadou",
    mois: `${new Date().toISOString().slice(0, 7)}-01`,
    montant: 75000,
    bien: "Studio 4",
    agence: nomAgence,
    telephoneAgence: whatsappAgence,
  });

  return (
    <>
      <EnTete surtitre="Votre agence" titre="Paramètres" sousTitre="Le nom et le numéro WhatsApp que voient vos locataires et vos propriétaires." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className={`${carte} p-5 sm:p-6`} aria-labelledby="titre-agence">
          <h2 id="titre-agence" className="font-semibold">Coordonnées de l&apos;agence</h2>
          <div className="mt-4">
            <Formulaire action={enregistrerParametres}>
              <Champ nom="nom_agence" libelle="Nom de l'agence" defaut={nomAgenceSaisi} requis maxLength={120} autoComplete="organization" />
              <Champ
                nom="whatsapp_agence"
                libelle="Numéro WhatsApp de l'agence"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="77 123 45 67"
                defaut={whatsappAgence ? formaterTelephone(whatsappAgence).replace(/ /g, " ") : ""}
                aide="Numéro sénégalais : +221 ajouté automatiquement. Autre pays : commencez par +."
              />
              <BoutonEnvoi>Enregistrer</BoutonEnvoi>
            </Formulaire>
          </div>
        </section>

        <section className={`${carte} p-5 sm:p-6`} aria-labelledby="titre-usage">
          <h2 id="titre-usage" className="font-semibold">Où ce numéro apparaît</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-texte-doux">
            <li>Dans chaque relance de loyer envoyée depuis le tableau de bord.</li>
            <li>Sur le rapport du propriétaire, avec un bouton « Écrire à l&apos;agence sur WhatsApp ».</li>
          </ul>
          <p className="mt-4 text-sm font-medium">Exemple de relance</p>
          <p className="mt-2 rounded-lg bg-fond p-3 text-sm leading-6">{exemple}</p>
          {whatsappAgence ? (
            <a
              href={lienWhatsApp(whatsappAgence, "")}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline"
            >
              Tester le numéro sur WhatsApp
            </a>
          ) : (
            <p className="mt-3 text-sm text-texte-doux">Sans numéro, la relance dit seulement « Merci de nous contacter ».</p>
          )}
        </section>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { Champ, BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { exigerUtilisateur } from "@/lib/auth";
import { changerMotDePasse } from "../actions";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default async function PageNouveauMotDePasse() {
  // On arrive ici depuis le lien reçu par e-mail : la session vient d'être ouverte.
  const { utilisateur } = await exigerUtilisateur();
  return (
    <>
      <h1 className="font-serif text-2xl font-semibold tracking-tight">Nouveau mot de passe</h1>
      <p className="mt-1 text-sm text-texte-doux">
        Choisissez un nouveau mot de passe pour <span className="font-medium text-texte">{utilisateur.email}</span>.
      </p>
      <Formulaire action={changerMotDePasse} className="mt-8 space-y-4">
        <Champ
          nom="mot_de_passe"
          libelle="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          aide="8 caractères minimum."
          requis
        />
        <Champ nom="confirmation" libelle="Confirmez le mot de passe" type="password" autoComplete="new-password" requis />
        <BoutonEnvoi className="w-full">Enregistrer le mot de passe</BoutonEnvoi>
      </Formulaire>
    </>
  );
}

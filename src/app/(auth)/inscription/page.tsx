import type { Metadata } from "next";
import Link from "next/link";
import { Champ, BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { inscrire } from "../actions";

export const metadata: Metadata = { title: "Créer un compte" };

export default function PageInscription() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Créer mon agence</h1>
      <p className="mt-1 text-sm text-texte-doux">Gratuit jusqu&apos;à 5 biens. Sans carte, sans engagement.</p>
      <Formulaire action={inscrire} className="mt-8 space-y-4">
        <Champ nom="nom_agence" libelle="Nom de l'agence" placeholder="Ex. Kaya Immo" autoComplete="organization" requis />
        <Champ nom="email" libelle="E-mail" type="email" autoComplete="email" requis />
        <Champ
          nom="mot_de_passe"
          libelle="Mot de passe"
          type="password"
          autoComplete="new-password"
          aide="8 caractères minimum."
          requis
        />
        <BoutonEnvoi className="w-full">Créer mon compte</BoutonEnvoi>
      </Formulaire>
      <p className="mt-6 text-sm text-texte-doux">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className="font-medium text-accent underline-offset-4 hover:underline">
          Se connecter
        </Link>
      </p>
    </>
  );
}

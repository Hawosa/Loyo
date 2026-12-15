import type { Metadata } from "next";
import Link from "next/link";
import { Champ, BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { connecter } from "../actions";

export const metadata: Metadata = { title: "Connexion" };

export default function PageConnexion() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Connexion</h1>
      <p className="mt-1 text-sm text-texte-doux">Retrouve les loyers de ton agence.</p>
      <Formulaire action={connecter} className="mt-8 space-y-4">
        <Champ nom="email" libelle="E-mail" type="email" autoComplete="email" requis />
        <Champ nom="mot_de_passe" libelle="Mot de passe" type="password" autoComplete="current-password" requis />
        <BoutonEnvoi className="w-full">Se connecter</BoutonEnvoi>
        <p className="text-right text-sm">
          <Link href="/mot-de-passe-oublie" className="text-texte-doux underline-offset-4 hover:text-texte hover:underline">
            Mot de passe oublié ?
          </Link>
        </p>
      </Formulaire>
      <p className="mt-6 text-sm text-texte-doux">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className="font-medium text-accent underline-offset-4 hover:underline">
          Créer mon agence
        </Link>
      </p>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Champ, BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { demanderNouveauMotDePasse } from "../actions";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default async function PageMotDePasseOublie({ searchParams }: PageProps<"/mot-de-passe-oublie">) {
  const { lien } = await searchParams;
  return (
    <>
      {lien === "expire" ? (
        <p role="alert" className="mb-6 rounded-lg bg-danger-doux px-3 py-2 text-sm text-danger">
          Ce lien n&apos;est plus valable (il a expiré ou a déjà servi). Demandez-en un nouveau ci-dessous.
        </p>
      ) : null}
      <h1 className="font-serif text-2xl font-semibold tracking-tight">Mot de passe oublié</h1>
      <p className="mt-1 text-sm text-texte-doux">
        Saisissez l&apos;adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </p>
      <Formulaire action={demanderNouveauMotDePasse} className="mt-8 space-y-4">
        <Champ nom="email" libelle="E-mail" type="email" autoComplete="email" requis />
        <BoutonEnvoi className="w-full">Recevoir le lien</BoutonEnvoi>
      </Formulaire>
      <p className="mt-6 text-sm text-texte-doux">
        <Link href="/connexion" className="font-medium text-accent underline-offset-4 hover:underline">
          Retour à la connexion
        </Link>
      </p>
    </>
  );
}

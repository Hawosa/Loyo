import type { Metadata } from "next";
import Link from "next/link";
import { BoutonEnvoi, Champ, Formulaire } from "@/components/formulaire";
import { styles } from "@/components/ui";
import { seConnecter } from "../actions";

export const metadata: Metadata = { title: "Connexion" };

export default function PageConnexion() {
  return (
    <div className={`${styles.carte} p-6`}>
      <h1 className="text-xl font-semibold">Connexion</h1>
      <p className="mt-1 text-sm text-texte-doux">Retrouve les loyers de ton agence.</p>
      <div className="mt-6">
        <Formulaire action={seConnecter}>
          <Champ libelle="E-mail" nom="email" type="email" autoComplete="email" inputMode="email" required />
          <Champ libelle="Mot de passe" nom="mot_de_passe" type="password" autoComplete="current-password" required />
          <BoutonEnvoi className="w-full" enCours="Connexion…">
            Se connecter
          </BoutonEnvoi>
        </Formulaire>
      </div>
      <p className="mt-6 text-sm text-texte-doux">
        Pas encore de compte ?{" "}
        <Link href="/inscription" className={styles.lien}>
          Créer mon agence
        </Link>
      </p>
    </div>
  );
}

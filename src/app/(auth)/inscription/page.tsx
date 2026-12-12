import type { Metadata } from "next";
import Link from "next/link";
import { BoutonEnvoi, Champ, Formulaire } from "@/components/formulaire";
import { styles } from "@/components/ui";
import { site } from "@/config/site";
import { sInscrire } from "../actions";

export const metadata: Metadata = { title: "Créer mon agence" };

export default function PageInscription() {
  return (
    <div className={`${styles.carte} p-6`}>
      <h1 className="text-xl font-semibold">Créer mon agence</h1>
      <p className="mt-1 text-sm text-texte-doux">
        Gratuit jusqu&apos;à {site.plans.gratuit.limiteBiens} biens. Sans carte bancaire.
      </p>
      <div className="mt-6">
        <Formulaire action={sInscrire}>
          <Champ libelle="Nom de l'agence" nom="nom_agence" autoComplete="organization" placeholder="Ex. Kaya Immo" required />
          <Champ libelle="E-mail" nom="email" type="email" autoComplete="email" inputMode="email" required />
          <Champ
            libelle="Mot de passe"
            nom="mot_de_passe"
            type="password"
            autoComplete="new-password"
            aide="8 caractères au minimum."
            required
          />
          <BoutonEnvoi className="w-full" enCours="Création…">
            Créer mon compte
          </BoutonEnvoi>
        </Formulaire>
      </div>
      <p className="mt-4 text-xs text-texte-doux">
        En créant un compte, tu acceptes les{" "}
        <Link href="/conditions" className={styles.lien}>
          conditions d&apos;utilisation
        </Link>{" "}
        et la{" "}
        <Link href="/confidentialite" className={styles.lien}>
          politique de confidentialité
        </Link>
        .
      </p>
      <p className="mt-6 text-sm text-texte-doux">
        Déjà inscrit ?{" "}
        <Link href="/connexion" className={styles.lien}>
          Se connecter
        </Link>
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Politique de confidentialité</h1>
      <div className="mt-8 space-y-6 text-texte-doux [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-texte">
        <section><h2>Données collectées</h2><p>Pour l&apos;agence : adresse e-mail, nom de l&apos;agence, mot de passe (chiffré). Pour la gestion locative : les propriétaires, biens, locataires, baux et paiements que l&apos;agence saisit elle-même.</p></section>
        <section><h2>Utilisation</h2><p>Ces données servent uniquement à faire fonctionner {site.nom} pour l&apos;agence. Elles ne sont ni vendues, ni utilisées pour de la publicité.</p></section>
        <section><h2>Isolement et sécurité</h2><p>Chaque agence a son propre espace. La base de données refuse qu&apos;une agence lise, modifie ou relie les données d&apos;une autre. Les rapports propriétaires sont accessibles uniquement par un lien secret, que l&apos;agence peut régénérer.</p></section>
        <section><h2>Hébergement</h2><p>Base de données en Europe (Paris), application servie par Vercel.</p></section>
        <section><h2>Tes droits</h2><p>Tu peux demander l&apos;accès, la correction ou la suppression de tes données : {site.contact}.</p></section>
      </div>
    </main>
  );
}

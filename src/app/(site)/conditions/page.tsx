import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Conditions d’utilisation" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Conditions d&apos;utilisation</h1>
      <div className="mt-8 space-y-6 text-texte-doux [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-texte">
        <section><h2>Le service</h2><p>{site.nom} aide les agences immobilières à suivre les loyers, relancer les locataires et informer les propriétaires. Les relances WhatsApp sont envoyées par l&apos;agence elle-même, depuis son propre téléphone.</p></section>
        <section><h2>Compte</h2><p>Un compte correspond à une agence. L&apos;agence est responsable des données qu&apos;elle saisit et de la confidentialité de son mot de passe.</p></section>
        <section><h2>Plans et résiliation</h2><p>Le plan Découverte est gratuit jusqu&apos;à 5 biens. Le plan Agence est mensuel et sans engagement.</p></section>
        <section><h2>Contact</h2><p>{site.contact}</p></section>
      </div>
    </main>
  );
}

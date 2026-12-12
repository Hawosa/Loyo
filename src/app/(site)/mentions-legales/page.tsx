import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Mentions légales" };

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Mentions légales</h1>
      <div className="mt-8 space-y-6 text-texte-doux [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-texte">
        <section><h2>Éditeur</h2><p>{site.nom}, [À COMPLÉTER : raison sociale, forme juridique, RCCM].</p><p>Adresse : {site.adresse}. Contact : {site.contact}.</p></section>
        <section><h2>Directeur de la publication</h2><p>[À COMPLÉTER]</p></section>
        <section><h2>Hébergement</h2><p>Application hébergée par Vercel Inc. (États-Unis). Base de données hébergée par Supabase, dans un centre de données situé à Paris (Union européenne).</p></section>
      </div>
    </main>
  );
}

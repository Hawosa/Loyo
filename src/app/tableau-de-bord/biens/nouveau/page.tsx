import type { Metadata } from "next";
import Link from "next/link";
import { lireProfil } from "@/lib/auth";
import { planDe } from "@/config/site";
import { bouton, carte } from "@/components/ui/classes";
import { BoutonEnvoi, Formulaire } from "@/components/ui/formulaire";
import { EnTete } from "../../_composants/en-tete";
import { ChampsBien } from "../../_composants/champs-bien";
import { creerBien } from "../../_actions/biens";

export const metadata: Metadata = { title: "Nouveau bien" };

export default async function PageNouveauBien() {
  const { supabase, plan } = await lireProfil();
  const [{ data: proprietaires }, { count }] = await Promise.all([
    supabase.from("proprietaires").select("id, nom_complet").order("nom_complet"),
    supabase.from("biens").select("id", { count: "exact", head: true }),
  ]);
  const p = planDe(plan);
  const plein = (count ?? 0) >= p.limiteBiens;

  return (
    <>
      <EnTete titre="Nouveau bien" sousTitre={<Link href="/tableau-de-bord/biens" className="hover:underline">← Biens</Link>} />
      <div className={`${carte} max-w-2xl p-5`}>
        {plein ? (
          <p className="text-sm">
            Ton plan {p.nom} est limité à {p.limiteBiens} biens.{" "}
            <Link href="/tarifs" className="font-medium text-accent hover:underline">
              Voir les plans
            </Link>
          </p>
        ) : !proprietaires?.length ? (
          <div className="space-y-3 text-sm">
            <p>Chaque bien appartient à un propriétaire. Commence par en ajouter un.</p>
            <Link href="/tableau-de-bord/proprietaires" className={bouton.principal}>
              Ajouter un propriétaire
            </Link>
          </div>
        ) : (
          <Formulaire action={creerBien}>
            <ChampsBien proprietaires={proprietaires} />
            <BoutonEnvoi>Créer le bien</BoutonEnvoi>
          </Formulaire>
        )}
      </div>
    </>
  );
}

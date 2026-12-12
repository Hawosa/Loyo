import { Champ, Selection } from "@/components/ui/formulaire";
import type { Bien } from "@/lib/types";

export const LIBELLES_TYPE: Record<string, string> = {
  studio: "Studio",
  appartement: "Appartement",
  villa: "Villa",
  magasin: "Magasin",
  bureau: "Bureau",
};

export function ChampsBien({
  proprietaires,
  bien,
}: {
  proprietaires: { id: string; nom_complet: string }[];
  bien?: Partial<Bien>;
}) {
  return (
    <>
      <Champ nom="nom" libelle="Nom du bien" placeholder="Ex. Appartement A2, Résidence Akwaba" defaut={bien?.nom} requis />
      <div className="grid gap-4 sm:grid-cols-2">
        <Selection
          nom="proprietaire_id"
          libelle="Propriétaire"
          vide="Choisir…"
          defaut={bien?.proprietaire_id}
          options={proprietaires.map((p) => ({ valeur: p.id, libelle: p.nom_complet }))}
        />
        <Selection
          nom="type"
          libelle="Type"
          defaut={bien?.type ?? "appartement"}
          options={Object.entries(LIBELLES_TYPE).map(([valeur, libelle]) => ({ valeur, libelle }))}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ nom="quartier" libelle="Quartier" placeholder="Ex. Cocody" defaut={bien?.quartier} />
        <Champ nom="ville" libelle="Ville" defaut={bien?.ville ?? "Abidjan"} requis />
      </div>
      <Champ nom="adresse" libelle="Adresse ou repère" placeholder="Ex. Riviera 3, près de la pharmacie" defaut={bien?.adresse} />
    </>
  );
}

import { Champ, Selection } from "@/components/ui/formulaire";
import type { Bien } from "@/lib/types";
import { VILLE_PAR_DEFAUT, VILLES_SENEGAL } from "@/config/villes";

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
      <Champ nom="nom" libelle="Nom du bien" placeholder="Ex. Appartement A2, Résidence Teranga" defaut={bien?.nom} requis />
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
        <Champ nom="quartier" libelle="Quartier" placeholder="Ex. Mermoz, Almadies, Sacré-Cœur" defaut={bien?.quartier} />
        <Champ
          nom="ville"
          libelle="Ville"
          defaut={bien?.ville ?? VILLE_PAR_DEFAUT}
          list="villes-senegal"
          autoComplete="off"
          aide="Choisissez dans la liste ou saisissez une autre ville."
          requis
        />
        <datalist id="villes-senegal">
          {VILLES_SENEGAL.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      </div>
      <Champ nom="adresse" libelle="Adresse ou repère" placeholder="Ex. Rue 10, près de la pharmacie" defaut={bien?.adresse} />
    </>
  );
}

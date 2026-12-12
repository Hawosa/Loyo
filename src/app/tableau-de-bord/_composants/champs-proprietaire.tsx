import { Champ } from "@/components/ui/formulaire";
import type { Proprietaire } from "@/lib/types";

export function ChampsProprietaire({ p }: { p?: Partial<Proprietaire> }) {
  return (
    <>
      <Champ nom="nom_complet" libelle="Nom complet" placeholder="Ex. Aminata Koné" defaut={p?.nom_complet} requis />
      <Champ nom="telephone" libelle="Téléphone WhatsApp" type="tel" placeholder="+33 6 00 00 00 00" defaut={p?.telephone} />
      <Champ nom="email" libelle="E-mail" type="email" defaut={p?.email} />
      <Champ nom="pays" libelle="Pays de résidence" placeholder="Ex. France" defaut={p?.pays} />
    </>
  );
}

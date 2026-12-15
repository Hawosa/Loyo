"use client";

import { useState } from "react";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { bouton } from "@/components/ui/classes";
import { BoutonEnvoi, Champ, Formulaire, Selection } from "@/components/ui/formulaire";
import { formaterDate, formaterMontant } from "@/lib/format";
import { encaisser } from "../_actions/encaissement";

export type DonneesLigne = {
  id: string;
  locataire: string;
  bien: string;
  bienId: string;
  quartier: string | null;
  montantDu: number;
  reste: number;
  statut: string;
  dateLimite: string;
  lienRelance: string;
  aujourdhui: string;
};

export function LigneEcheance({ l }: { l: DonneesLigne }) {
  const [ouvert, setOuvert] = useState(false);
  const nonPaye = l.statut !== "payee";

  return (
    <li className="px-4 py-3 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="min-w-0 truncate font-medium">{l.locataire}</p>
            <BadgeStatut statut={l.statut} />
          </div>
          <p className="truncate text-sm text-texte-doux">
            <a href={`/tableau-de-bord/biens/${l.bienId}`} className="hover:text-texte hover:underline">
              {l.bien}
            </a>
            {l.quartier ? ` · ${l.quartier}` : ""} · avant le {formaterDate(l.dateLimite)}
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-4">
          <div className="flex items-baseline justify-between gap-3 sm:block sm:text-right">
            <p className="chiffres whitespace-nowrap font-medium">{formaterMontant(l.montantDu)}</p>
            <p className={`chiffres whitespace-nowrap text-sm ${l.reste > 0 ? "text-texte-doux" : "text-succes"}`}>
              {l.reste > 0 ? `Reste ${formaterMontant(l.reste)}` : "Soldé"}
            </p>
          </div>
          {nonPaye ? (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <a
                href={l.lienRelance}
                target="_blank"
                rel="noopener noreferrer"
                className={bouton.secondaire}
                aria-label={`Relancer ${l.locataire} sur WhatsApp`}
              >
                Relancer
              </a>
              <button
                type="button"
                className={bouton.principal}
                aria-expanded={ouvert}
                onClick={() => setOuvert((v) => !v)}
              >
                Encaisser
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {ouvert ? (
        <div className="mt-3 rounded-lg border border-bordure bg-surface-2 p-4">
          <Formulaire action={encaisser} className="grid gap-3 sm:grid-cols-4 sm:items-end" surSucces={() => setOuvert(false)}>
            <input type="hidden" name="echeance_id" value={l.id} />
            <Champ nom="montant" libelle="Montant (FCFA)" inputMode="numeric" defaut={l.reste} requis />
            <Champ nom="paye_le" libelle="Payé le" type="date" defaut={l.aujourdhui} max={l.aujourdhui} requis />
            <Selection
              nom="moyen"
              libelle="Moyen"
              defaut="mobile_money"
              options={[
                { valeur: "mobile_money", libelle: "Mobile Money" },
                { valeur: "especes", libelle: "Espèces" },
                { valeur: "virement", libelle: "Virement" },
              ]}
            />
            <div className="flex gap-2">
              <BoutonEnvoi className="flex-1">Valider</BoutonEnvoi>
              <button type="button" className={bouton.discret} onClick={() => setOuvert(false)}>
                Annuler
              </button>
            </div>
          </Formulaire>
        </div>
      ) : null}
    </li>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeStatut } from "@/components/ui/badge-statut";
import { bouton } from "@/components/ui/classes";
import { BoutonEnvoi, Champ, Formulaire, Selection } from "@/components/ui/formulaire";
import { formaterDate, formaterMontant, joursEntre } from "@/lib/format";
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
  soldeLe: string | null;
};

const compacter = (c: string) => c.replace("min-h-11", "min-h-9").replace("px-4", "px-3").replace("text-sm", "text-[13px]");

function Retard({ l }: { l: DonneesLigne }) {
  if (l.statut !== "en_retard") return null;
  const j = joursEntre(l.dateLimite, l.aujourdhui);
  return <p className="text-xs text-danger">{j} jour{j > 1 ? "s" : ""} de retard</p>;
}

function Montant({ valeur, className = "" }: { valeur: number; className?: string }) {
  return (
    <span className={`chiffres whitespace-nowrap ${className}`}>
      {formaterMontant(valeur, false)} <span className="text-xs font-normal text-texte-doux">FCFA</span>
    </span>
  );
}

function FormulaireEncaissement({ l, fermer }: { l: DonneesLigne; fermer: () => void }) {
  return (
    <div className="rounded-md border border-bordure bg-fond p-4">
      <Formulaire action={encaisser} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end" surSucces={fermer}>
        <input type="hidden" name="echeance_id" value={l.id} />
        <Champ nom="montant" libelle="Montant (FCFA)" inputMode="numeric" defaut={l.reste} requis />
        <Champ nom="paye_le" libelle="Payé le" type="date" defaut={l.aujourdhui} max={l.aujourdhui} requis />
        <Selection
          nom="moyen"
          libelle="Moyen de paiement"
          defaut="mobile_money"
          options={[
            { valeur: "mobile_money", libelle: "Wave / Orange Money" },
            { valeur: "especes", libelle: "Espèces" },
            { valeur: "virement", libelle: "Virement bancaire" },
          ]}
        />
        <div className="flex gap-2">
          <BoutonEnvoi className="flex-1">Valider</BoutonEnvoi>
          <button type="button" className={bouton.discret} onClick={fermer}>
            Annuler
          </button>
        </div>
      </Formulaire>
    </div>
  );
}

function Actions({ l, ouvert, basculer, compact }: { l: DonneesLigne; ouvert: boolean; basculer: () => void; compact?: boolean }) {
  const sec = compact ? compacter(bouton.secondaire) : bouton.secondaire;
  const pri = compact ? compacter(bouton.principal) : bouton.principal;
  return (
    <>
      <a
        href={l.lienRelance}
        target="_blank"
        rel="noopener noreferrer"
        className={sec}
        aria-label={`Relancer ${l.locataire} sur WhatsApp`}
      >
        Relancer
      </a>
      <button type="button" className={pri} aria-expanded={ouvert} onClick={basculer}>
        Encaisser
      </button>
    </>
  );
}

/** Ligne du tableau des échéances (ordinateur). */
export function LigneEcheanceTableau({ l }: { l: DonneesLigne }) {
  const [ouvert, setOuvert] = useState(false);
  const nonPaye = l.statut !== "payee";
  const cellule = "px-4 py-3.5 align-middle";
  return (
    <>
      <tr className={ouvert ? "" : "border-b border-bordure last:border-b-0"}>
        <td className={`${cellule} pl-6`}>
          <p className="font-medium">{l.locataire}</p>
          <Retard l={l} />
        </td>
        <td className={cellule}>
          <Link href={`/tableau-de-bord/biens/${l.bienId}`} className="hover:underline">
            {l.bien}
          </Link>
          {l.quartier ? <p className="text-[13px] text-texte-doux">{l.quartier}</p> : null}
        </td>
        <td className={`${cellule} chiffres whitespace-nowrap`}>{formaterDate(l.dateLimite)}</td>
        <td className={`${cellule} text-right font-medium`}>
          <Montant valeur={l.montantDu} />
        </td>
        <td className={`${cellule} text-right text-texte-doux`}>
          {l.reste > 0 ? <Montant valeur={l.reste} /> : <span aria-label="Rien">—</span>}
        </td>
        <td className={cellule}>
          <BadgeStatut statut={l.statut} />
        </td>
        <td className={`${cellule} pr-6`}>
          <div className="flex justify-end gap-2">
            {nonPaye ? (
              <Actions l={l} ouvert={ouvert} basculer={() => setOuvert((v) => !v)} compact />
            ) : (
              <span className="text-[13px] whitespace-nowrap text-texte-doux">
                {l.soldeLe ? `Soldé le ${formaterDate(l.soldeLe)}` : "Soldé"}
              </span>
            )}
          </div>
        </td>
      </tr>
      {ouvert ? (
        <tr className="border-b border-bordure last:border-b-0">
          <td colSpan={7} className="px-6 pb-4">
            <FormulaireEncaissement l={l} fermer={() => setOuvert(false)} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

/** Carte d'échéance (téléphone et tablette). */
export function LigneEcheance({ l }: { l: DonneesLigne }) {
  const [ouvert, setOuvert] = useState(false);
  const nonPaye = l.statut !== "payee";
  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{l.locataire}</p>
          <p className="truncate text-[13px] text-texte-doux">
            <Link href={`/tableau-de-bord/biens/${l.bienId}`} className="hover:underline">
              {l.bien}
            </Link>
            {l.quartier ? ` · ${l.quartier}` : ""}
          </p>
        </div>
        <BadgeStatut statut={l.statut} />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <div className="text-[13px] text-texte-doux">
          Avant le {formaterDate(l.dateLimite)}
          <Retard l={l} />
        </div>
        <div className="text-right">
          {l.reste > 0 ? (
            <p className="font-medium">
              <span className="text-[13px] font-normal text-texte-doux">Reste </span>
              <Montant valeur={l.reste} />
            </p>
          ) : (
            <p className="text-[13px] text-succes">{l.soldeLe ? `Soldé le ${formaterDate(l.soldeLe)}` : "Soldé"}</p>
          )}
          {l.reste > 0 && l.reste !== l.montantDu ? (
            <p className="text-xs text-texte-doux">
              sur <Montant valeur={l.montantDu} />
            </p>
          ) : null}
        </div>
      </div>
      {nonPaye ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
          <Actions l={l} ouvert={ouvert} basculer={() => setOuvert((v) => !v)} />
        </div>
      ) : null}
      {ouvert ? (
        <div className="mt-3">
          <FormulaireEncaissement l={l} fermer={() => setOuvert(false)} />
        </div>
      ) : null}
    </li>
  );
}

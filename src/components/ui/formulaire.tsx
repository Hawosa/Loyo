"use client";

import { createContext, useActionState, useContext, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { EtatAction } from "@/lib/types";
import { bouton, champ as classeChamp } from "./classes";

type Action = (etat: EtatAction, fd: FormData) => Promise<EtatAction>;

const Contexte = createContext<EtatAction>({});

export function Formulaire({
  action,
  children,
  className = "space-y-4",
  reinitialiser = false,
  surSucces,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  reinitialiser?: boolean;
  surSucces?: () => void;
}) {
  const [etat, envoyer] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (etat.ok) {
      if (reinitialiser) ref.current?.reset();
      surSucces?.();
    }
  }, [etat, reinitialiser, surSucces]);

  return (
    <Contexte.Provider value={etat}>
      <form ref={ref} action={envoyer} className={className} noValidate>
        {etat.message ? (
          <p
            role={etat.ok ? "status" : "alert"}
            className={`rounded-lg px-3 py-2 text-sm ${
              etat.ok ? "bg-succes-doux text-succes" : "bg-danger-doux text-danger"
            }`}
          >
            {etat.message}
          </p>
        ) : null}
        {children}
      </form>
    </Contexte.Provider>
  );
}

export function Champ({
  nom,
  libelle,
  aide,
  type = "text",
  defaut,
  requis,
  ...reste
}: {
  nom: string;
  libelle: string;
  aide?: string;
  type?: string;
  defaut?: string | number | null;
  requis?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name" | "type" | "defaultValue">) {
  const etat = useContext(Contexte);
  const erreur = etat.erreurs?.[nom];
  const id = `champ-${nom}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-texte">
        {libelle}
        {requis ? null : <span className="font-normal text-texte-doux"> (facultatif)</span>}
      </label>
      <input
        id={id}
        name={nom}
        type={type}
        defaultValue={defaut ?? undefined}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={erreur ? `${id}-erreur` : aide ? `${id}-aide` : undefined}
        className={`${classeChamp} ${erreur ? "border-danger" : ""}`}
        {...reste}
      />
      {erreur ? (
        <p id={`${id}-erreur`} className="text-sm text-danger">
          {erreur}
        </p>
      ) : aide ? (
        <p id={`${id}-aide`} className="text-sm text-texte-doux">
          {aide}
        </p>
      ) : null}
    </div>
  );
}

export function Selection({
  nom,
  libelle,
  options,
  defaut,
  requis = true,
  vide,
}: {
  nom: string;
  libelle: string;
  options: { valeur: string; libelle: string }[];
  defaut?: string | null;
  requis?: boolean;
  vide?: string;
}) {
  const etat = useContext(Contexte);
  const erreur = etat.erreurs?.[nom];
  const id = `champ-${nom}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-texte">
        {libelle}
        {requis ? null : <span className="font-normal text-texte-doux"> (facultatif)</span>}
      </label>
      <select
        id={id}
        name={nom}
        defaultValue={defaut ?? ""}
        aria-invalid={erreur ? true : undefined}
        className={`${classeChamp} ${erreur ? "border-danger" : ""}`}
      >
        {vide ? <option value="">{vide}</option> : null}
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
      {erreur ? <p className="text-sm text-danger">{erreur}</p> : null}
    </div>
  );
}

export function BoutonEnvoi({
  children,
  variante = "principal",
  className = "",
  enCours = "Un instant…",
}: {
  children: ReactNode;
  variante?: keyof typeof bouton;
  className?: string;
  enCours?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${bouton[variante]} ${className}`}>
      {pending ? enCours : children}
    </button>
  );
}

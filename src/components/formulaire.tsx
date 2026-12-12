"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { EtatFormulaire } from "@/lib/validation";
import { Message, styles } from "./ui";

type Action = (etat: EtatFormulaire, fd: FormData) => Promise<EtatFormulaire>;

/** Formulaire relié à une Server Action, avec message d'erreur ou de succès. */
export function Formulaire({
  action,
  children,
  className = "space-y-4",
}: {
  action: Action;
  children: ReactNode;
  className?: string;
}) {
  const [etat, envoyer] = useActionState(action, {});
  return (
    <form action={envoyer} className={className} noValidate>
      {etat.erreur ? <Message type="erreur">{etat.erreur}</Message> : null}
      {etat.ok ? <Message type="succes">{etat.ok}</Message> : null}
      {children}
    </form>
  );
}

export function BoutonEnvoi({
  children,
  enCours = "Un instant…",
  variante = "principal",
  className = "",
}: {
  children: ReactNode;
  enCours?: string;
  variante?: "principal" | "secondaire" | "danger";
  className?: string;
}) {
  const { pending } = useFormStatus();
  const base =
    variante === "danger" ? styles.boutonDanger : variante === "secondaire" ? styles.boutonSecondaire : styles.bouton;
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={`${base} ${className}`}>
      {pending ? enCours : children}
    </button>
  );
}

/** Bouton qui demande une confirmation avant d'envoyer le formulaire. */
export function BoutonConfirme({
  children,
  question,
  variante = "danger",
  className = "",
}: {
  children: ReactNode;
  question: string;
  variante?: "principal" | "secondaire" | "danger";
  className?: string;
}) {
  const { pending } = useFormStatus();
  const base =
    variante === "danger" ? styles.boutonDanger : variante === "secondaire" ? styles.boutonSecondaire : styles.bouton;
  return (
    <button
      type="submit"
      disabled={pending}
      className={`${base} ${className}`}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {pending ? "Un instant…" : children}
    </button>
  );
}

export function Champ({
  libelle,
  nom,
  aide,
  ...props
}: {
  libelle: string;
  nom: string;
  aide?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const idAide = aide ? `${nom}-aide` : undefined;
  return (
    <div>
      <label htmlFor={nom} className={styles.libelle}>
        {libelle}
      </label>
      <input id={nom} name={nom} className={styles.champ} aria-describedby={idAide} {...props} />
      {aide ? (
        <p id={idAide} className={styles.aide}>
          {aide}
        </p>
      ) : null}
    </div>
  );
}

export function Liste({
  libelle,
  nom,
  options,
  aide,
  ...props
}: {
  libelle: string;
  nom: string;
  options: { valeur: string; texte: string }[];
  aide?: string;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div>
      <label htmlFor={nom} className={styles.libelle}>
        {libelle}
      </label>
      <select id={nom} name={nom} className={styles.champ} {...props}>
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.texte}
          </option>
        ))}
      </select>
      {aide ? <p className={styles.aide}>{aide}</p> : null}
    </div>
  );
}

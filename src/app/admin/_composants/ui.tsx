import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { LIBELLES_ETAT, type Etat } from "@/lib/abonnement";
import { carte } from "@/components/ui/classes";

export { EnTete } from "@/app/tableau-de-bord/_composants/en-tete";

const STYLES_ETAT: Record<Etat, string> = {
  essai: "bg-accent-doux text-accent",
  actif: "bg-succes-doux text-succes",
  expire_bientot: "bg-alerte-doux text-alerte",
  expire: "bg-danger-doux text-danger",
  inactif: "bg-surface-2 text-texte-doux",
};

/** Badge d'état : le mot écrit + une pastille (jamais la couleur seule). */
export function BadgeEtat({ etat }: { etat: Etat }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES_ETAT[etat]}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {LIBELLES_ETAT[etat]}
    </span>
  );
}

export function BadgeNeutre({ children, ton = "neutre" }: { children: ReactNode; ton?: "neutre" | "alerte" | "danger" | "succes" }) {
  const c = {
    neutre: "bg-surface-2 text-texte-doux",
    alerte: "bg-alerte-doux text-alerte",
    danger: "bg-danger-doux text-danger",
    succes: "bg-succes-doux text-succes",
  }[ton];
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${c}`}>{children}</span>;
}

/** Carte chiffre : icône, libellé, valeur (serif, tabulaire), variation. */
export function CarteChiffre({ Icone, titre, valeur, note }: { Icone: LucideIcon; titre: string; valeur: ReactNode; note: ReactNode }) {
  return (
    <div className="bg-surface p-4 sm:px-5 sm:py-5">
      <dt className="flex items-center gap-2 text-[13px] text-texte-doux">
        <Icone size={18} strokeWidth={1.75} aria-hidden="true" className="text-or-texte" />
        {titre}
      </dt>
      <dd className="chiffres mt-2.5 font-serif text-[24px] leading-8 font-medium tracking-[-0.01em] sm:text-[30px] sm:leading-9">{valeur}</dd>
      <dd className="mt-1 text-[13px] text-texte-doux">{note}</dd>
    </div>
  );
}

/** État vide : une phrase utile + l'action suivante. */
export function EtatVide({ Icone, titre, texte, action }: { Icone: LucideIcon; titre: string; texte: ReactNode; action?: { href: string; libelle: string } }) {
  return (
    <div className="flex flex-col items-start gap-2 px-5 py-8 sm:items-center sm:text-center">
      <Icone size={18} strokeWidth={1.75} aria-hidden="true" className="text-or-texte" />
      <p className="font-medium">{titre}</p>
      <p className="max-w-md text-texte-doux">{texte}</p>
      {action ? (
        <Link href={action.href} className="mt-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
          {action.libelle}
        </Link>
      ) : null}
    </div>
  );
}

/** Bloc titré à filets fins. */
export function Section({ titre, aDroite, children, className = "" }: { titre: string; aDroite?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${carte} ${className}`}>
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-bordure px-4 py-3 sm:px-5">
        <h2 className="font-serif text-[17px] leading-6 font-medium">{titre}</h2>
        {aDroite}
      </div>
      {children}
    </section>
  );
}

/** Pagination simple « Précédent / Suivant ». */
export function Pagination({ page, pages, lien }: { page: number; pages: number; lien: (p: number) => string }) {
  if (pages <= 1) return null;
  const cls = "inline-flex min-h-11 items-center rounded-md border border-bordure-forte bg-surface px-4 text-sm font-medium hover:bg-surface-2";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-bordure px-4 py-3 sm:px-5">
      {page > 1 ? <Link href={lien(page - 1)} className={cls}>Précédent</Link> : <span />}
      <p className="chiffres text-[13px] text-texte-doux">Page {page} sur {pages}</p>
      {page < pages ? <Link href={lien(page + 1)} className={cls}>Suivant</Link> : <span />}
    </nav>
  );
}

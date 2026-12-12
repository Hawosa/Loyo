"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ONGLETS = [
  { href: "/tableau-de-bord", libelle: "Ce mois-ci", icone: "calendrier" },
  { href: "/tableau-de-bord/biens", libelle: "Biens", icone: "maison" },
  { href: "/tableau-de-bord/locataires", libelle: "Locataires", icone: "personne" },
  { href: "/tableau-de-bord/proprietaires", libelle: "Propriétaires", icone: "cle" },
] as const;

function Icone({ nom }: { nom: (typeof ONGLETS)[number]["icone"] }) {
  const commun = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "size-5 shrink-0",
    "aria-hidden": true,
  };
  switch (nom) {
    case "calendrier":
      return (
        <svg {...commun}>
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
      );
    case "maison":
      return (
        <svg {...commun}>
          <path d="M4 10.5 12 4l8 6.5V20H4z" />
          <path d="M10 20v-5h4v5" />
        </svg>
      );
    case "personne":
      return (
        <svg {...commun}>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
        </svg>
      );
    case "cle":
      return (
        <svg {...commun}>
          <circle cx="8" cy="14" r="4" />
          <path d="m11 11 8.5-8.5M16 6l2.5 2.5M14 8l2 2" />
        </svg>
      );
  }
}

function estActif(chemin: string, href: string) {
  return href === "/tableau-de-bord" ? chemin === href : chemin === href || chemin.startsWith(`${href}/`);
}

export function NavigationLaterale() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale" className="flex flex-col gap-1">
      {ONGLETS.map((o) => {
        const actif = estActif(chemin, o.href);
        return (
          <Link
            key={o.href}
            href={o.href}
            aria-current={actif ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
              actif ? "bg-accent-doux text-accent" : "text-texte-doux hover:bg-surface-2 hover:text-texte"
            }`}
          >
            <Icone nom={o.icone} />
            {o.libelle}
          </Link>
        );
      })}
    </nav>
  );
}

export function BarreOnglets() {
  const chemin = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className="non-imprimable fixed inset-x-0 bottom-0 z-20 border-t border-bordure bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-4">
        {ONGLETS.map((o) => {
          const actif = estActif(chemin, o.href);
          return (
            <li key={o.href}>
              <Link
                href={o.href}
                aria-current={actif ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium ${
                  actif ? "text-accent" : "text-texte-doux"
                }`}
              >
                <Icone nom={o.icone} />
                <span className="truncate">{o.libelle}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

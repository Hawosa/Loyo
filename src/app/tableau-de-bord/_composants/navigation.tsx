"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const onglets = [
  { href: "/tableau-de-bord", libelle: "Ce mois-ci", icone: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4" },
  { href: "/tableau-de-bord/biens", libelle: "Biens", icone: "M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5" },
  { href: "/tableau-de-bord/locataires", libelle: "Locataires", icone: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" },
  { href: "/tableau-de-bord/proprietaires", libelle: "Propriétaires", icone: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 19c.6-3 2.8-4.8 5.5-4.8S12.9 16 13.5 19M16 11a3 3 0 1 0 0-6M17 14.3c2.3.4 4 2.1 4.5 4.7" },
];

function actif(chemin: string, href: string) {
  return href === "/tableau-de-bord" ? chemin === href : chemin === href || chemin.startsWith(`${href}/`);
}

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function NavigationLaterale() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale" className="space-y-1">
      {onglets.map((o) => {
        const est = actif(chemin, o.href);
        return (
          <Link
            key={o.href}
            href={o.href}
            aria-current={est ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium ${
              est ? "bg-accent-doux text-accent" : "text-texte-doux hover:bg-surface-2 hover:text-texte"
            }`}
          >
            <Icone d={o.icone} />
            {o.libelle}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavigationBas() {
  const chemin = usePathname();
  return (
    <nav
      aria-label="Navigation principale"
      className="sans-impression fixed inset-x-0 bottom-0 z-20 border-t border-bordure bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid grid-cols-4">
        {onglets.map((o) => {
          const est = actif(chemin, o.href);
          return (
            <li key={o.href}>
              <Link
                href={o.href}
                aria-current={est ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  est ? "text-accent" : "text-texte-doux"
                }`}
              >
                <Icone d={o.icone} />
                {o.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

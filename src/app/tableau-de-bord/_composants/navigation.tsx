"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Onglet = { href: string; libelle: string; court?: string; icone: string };

const icones = {
  mois: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4",
  biens: "M4 11 12 4l8 7M6 9.5V20h12V9.5M10 20v-5h4v5",
  locataires: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5",
  proprietaires:
    "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 19c.6-3 2.8-4.8 5.5-4.8S12.9 16 13.5 19M16 11a3 3 0 1 0 0-6M17 14.3c2.3.4 4 2.1 4.5 4.7",
  parametres:
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 0 1-1.7 1l-.3 2h-4l-.3-2a7 7 0 0 1-1.7-1l-1.9.7-2-3.4 1.6-1.2a7 7 0 0 1 0-3L3 9.3l2-3.4 1.9.7a7 7 0 0 1 1.7-1l.3-2h4l.3 2a7 7 0 0 1 1.7 1l1.9-.7 2 3.4-1.6 1.2a7 7 0 0 1 0 3Z",
};

/** Menu regroupé par métier : pilotage, patrimoine, location. */
const groupes: { titre: string; onglets: Onglet[] }[] = [
  { titre: "Pilotage", onglets: [{ href: "/tableau-de-bord", libelle: "Tableau de bord", court: "Ce mois-ci", icone: icones.mois }] },
  {
    titre: "Patrimoine",
    onglets: [
      { href: "/tableau-de-bord/biens", libelle: "Biens", icone: icones.biens },
      { href: "/tableau-de-bord/proprietaires", libelle: "Propriétaires", icone: icones.proprietaires },
    ],
  },
  { titre: "Location", onglets: [{ href: "/tableau-de-bord/locataires", libelle: "Locataires", icone: icones.locataires }] },
  { titre: "Agence", onglets: [{ href: "/tableau-de-bord/parametres", libelle: "Paramètres", icone: icones.parametres }] },
];

/** Ordre de la barre du bas sur téléphone (inchangé). */
const ordreMobile = ["/tableau-de-bord", "/tableau-de-bord/biens", "/tableau-de-bord/locataires", "/tableau-de-bord/proprietaires"];
const tous = groupes.flatMap((g) => g.onglets);
const ongletsMobile = ordreMobile.map((h) => tous.find((o) => o.href === h)!);

function actif(chemin: string, href: string) {
  return href === "/tableau-de-bord" ? chemin === href : chemin === href || chemin.startsWith(`${href}/`);
}

function Icone({ d, className = "h-[18px] w-[18px]" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} shrink-0 fill-none stroke-current`} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function NavigationLaterale() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale" className="space-y-7">
      {groupes.map((g) => (
        <div key={g.titre}>
          <p className="px-3 pb-2.5 text-[10.5px] leading-none font-medium tracking-[0.14em] text-or uppercase">{g.titre}</p>
          <ul className="space-y-1">
            {g.onglets.map((o) => {
              const est = actif(chemin, o.href);
              return (
                <li key={o.href}>
                  <Link
                    href={o.href}
                    aria-current={est ? "page" : undefined}
                    className={`relative flex min-h-11 items-center gap-3 rounded-md px-3 font-medium transition-colors ${
                      est
                        ? "bg-nav-survol text-nav-actif before:absolute before:inset-y-2.5 before:-left-4 before:w-[3px] before:rounded-r-sm before:bg-or"
                        : "text-nav-texte hover:bg-nav-survol hover:text-nav-actif"
                    }`}
                  >
                    <Icone d={o.icone} />
                    {o.libelle}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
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
        {ongletsMobile.map((o) => {
          const est = actif(chemin, o.href);
          return (
            <li key={o.href}>
              <Link
                href={o.href}
                aria-current={est ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  est ? "text-accent before:absolute before:inset-x-[30%] before:top-0 before:h-0.5 before:bg-or" : "text-texte-doux"
                }`}
              >
                <Icone d={o.icone} className="h-5 w-5" />
                {o.court ?? o.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

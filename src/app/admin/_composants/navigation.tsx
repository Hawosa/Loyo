"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, LayoutDashboard, ScrollText, Users, WalletCards, type LucideIcon } from "lucide-react";

type Onglet = { href: string; libelle: string; court: string; Icone: LucideIcon };

const onglets: Onglet[] = [
  { href: "/admin", libelle: "Vue d'ensemble", court: "Vue", Icone: LayoutDashboard },
  { href: "/admin/utilisateurs", libelle: "Utilisateurs", court: "Clients", Icone: Users },
  { href: "/admin/abonnements", libelle: "Abonnements", court: "Abonnements", Icone: WalletCards },
  { href: "/admin/paiements", libelle: "Paiements", court: "Paiements", Icone: Banknote },
  { href: "/admin/journal", libelle: "Journal", court: "Journal", Icone: ScrollText },
];

function actif(chemin: string, href: string) {
  return href === "/admin" ? chemin === href : chemin === href || chemin.startsWith(`${href}/`);
}

export function NavigationAdmin() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation admin">
      <p className="px-3 pb-2.5 text-[10.5px] leading-none font-medium tracking-[0.14em] text-or uppercase">Tour de contrôle</p>
      <ul className="space-y-1">
        {onglets.map(({ href, libelle, Icone }) => {
          const est = actif(chemin, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={est ? "page" : undefined}
                className={`relative flex min-h-11 items-center gap-3 rounded-md px-3 font-medium transition-colors ${
                  est
                    ? "bg-nav-survol text-nav-actif before:absolute before:inset-y-2.5 before:-left-4 before:w-[3px] before:rounded-r-sm before:bg-or"
                    : "text-nav-texte hover:bg-nav-survol hover:text-nav-actif"
                }`}
              >
                <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
                {libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function NavigationAdminBas() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation admin" className="fixed inset-x-0 bottom-0 z-20 border-t border-bordure bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {onglets.map(({ href, court, Icone }) => {
          const est = actif(chemin, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={est ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  est ? "text-accent before:absolute before:inset-x-[28%] before:top-0 before:h-0.5 before:bg-or" : "text-texte-doux"
                }`}
              >
                <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
                {court}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

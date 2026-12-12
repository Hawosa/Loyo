import type { Metadata } from "next";
import Link from "next/link";
import { seDeconnecter } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { BarreOnglets, NavigationLaterale } from "@/components/navigation";
import { exigerUtilisateur } from "@/lib/auth";
import { site, limiteBiens } from "@/config/site";

export const metadata: Metadata = { title: "Espace agence", robots: { index: false, follow: false } };

export default async function LayoutEspace({ children }: LayoutProps<"/tableau-de-bord">) {
  const { agence } = await exigerUtilisateur();
  const plan = agence.plan === "pro" ? site.plans.pro : site.plans.gratuit;

  return (
    <div className="flex min-h-full flex-1">
      <aside className="non-imprimable sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-bordure bg-surface px-3 py-5 md:flex">
        <Link href="/tableau-de-bord" className="mb-6 inline-flex min-h-11 items-center px-3" aria-label="Loyo, ce mois-ci">
          <Logo />
        </Link>
        <NavigationLaterale />
        <div className="mt-auto space-y-3 border-t border-bordure px-3 pt-4">
          <div>
            <p className="truncate text-sm font-medium">{agence.nom}</p>
            <p className="text-xs text-texte-doux">
              Plan {plan.nom} · {limiteBiens(agence.plan)} biens max.
            </p>
          </div>
          <form action={seDeconnecter}>
            <button type="submit" className="min-h-11 text-sm text-texte-doux hover:text-texte">
              Se déconnecter
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="non-imprimable flex items-center justify-between border-b border-bordure bg-surface px-4 py-2 md:hidden">
          <Link href="/tableau-de-bord" className="inline-flex min-h-11 items-center" aria-label="Loyo, ce mois-ci">
            <Logo />
          </Link>
          <form action={seDeconnecter}>
            <button type="submit" className="min-h-11 px-2 text-sm text-texte-doux">
              Déconnexion
            </button>
          </form>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-28 md:px-8 md:pt-10 md:pb-12">{children}</main>
      </div>
      <BarreOnglets />
    </div>
  );
}

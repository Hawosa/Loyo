import Link from "next/link";
import { Logo } from "@/components/logo";
import { lireProfil } from "@/lib/auth";
import { planDe } from "@/config/site";
import { deconnecter } from "@/app/(auth)/actions";
import { NavigationBas, NavigationLaterale } from "./_composants/navigation";

export default async function LayoutTableauDeBord({ children }: LayoutProps<"/tableau-de-bord">) {
  const { nomAgence, plan, utilisateur } = await lireProfil();
  const p = planDe(plan);

  return (
    <div className="flex min-h-full flex-1">
      <aside className="sans-impression hidden w-60 shrink-0 flex-col border-r border-bordure bg-surface px-4 py-5 lg:flex">
        <Link href="/tableau-de-bord" className="px-2">
          <Logo />
        </Link>
        <div className="mt-8 flex-1">
          <NavigationLaterale />
        </div>
        <div className="space-y-3 border-t border-bordure pt-4 text-sm">
          <div className="px-2">
            <p className="truncate font-medium">{nomAgence}</p>
            <p className="truncate text-texte-doux">{utilisateur.email}</p>
            <p className="mt-1 text-xs text-texte-doux">
              Plan {p.nom} · {p.limiteBiens} biens max
            </p>
          </div>
          <form action={deconnecter}>
            <button type="submit" className="min-h-11 w-full rounded-lg px-2 text-left text-texte-doux hover:bg-surface-2 hover:text-texte">
              Se déconnecter
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sans-impression flex items-center justify-between border-b border-bordure bg-surface px-4 py-3 lg:hidden">
          <Link href="/tableau-de-bord">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <span className="max-w-32 truncate text-sm text-texte-doux max-[400px]:hidden">{nomAgence}</span>
            <form action={deconnecter}>
              <button type="submit" className="min-h-11 rounded-lg px-3 text-sm text-texte-doux hover:bg-surface-2" aria-label="Se déconnecter">
                Quitter
              </button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
      </div>
      <NavigationBas />
    </div>
  );
}

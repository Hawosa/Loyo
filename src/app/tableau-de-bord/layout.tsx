import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { lireProfil } from "@/lib/auth";
import { planDe } from "@/config/site";
import { deconnecter } from "@/app/(auth)/actions";
import { aujourdhui, formaterJourComplet } from "@/lib/format";
import { NavigationBas, NavigationLaterale } from "./_composants/navigation";

function initiales(texte: string) {
  const mots = texte.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((mots[0]?.[0] ?? "") + (mots[1]?.[0] ?? mots[0]?.[1] ?? "")).toUpperCase() || "SI";
}

export default async function LayoutTableauDeBord({ children }: LayoutProps<"/tableau-de-bord">) {
  const { nomAgence, plan, utilisateur, supabase } = await lireProfil();
  // L'admin gère l'application, il n'est pas une agence : son espace est /admin.
  // (Couvre aussi les liens e-mail et /connexion qui mènent ici.)
  const { data: estAdmin } = await supabase.rpc("est_admin");
  if (estAdmin === true) redirect("/admin");
  const p = planDe(plan);
  const email = utilisateur.email ?? "";

  return (
    <div className="flex min-h-full flex-1">
      <aside className="sans-impression hidden w-62 shrink-0 border-r border-or/60 bg-nav-fond text-nav-texte lg:block">
        <div className="sticky top-0 flex h-dvh flex-col px-4 pt-7 pb-5">
        <Link href="/tableau-de-bord" className="rounded-md px-2">
          <Logo inverse />
        </Link>
        <div className="mt-9 flex-1">
          <NavigationLaterale />
        </div>
        <div className="space-y-1 border-t border-nav-bordure pt-4">
          <div className="px-2 pb-2">
            <p className="truncate font-medium text-nav-actif">{nomAgence}</p>
            <p className="mt-0.5 text-xs text-nav-texte">
              Plan {p.nom} · <span className="text-or">{p.limiteBiens} biens max</span>
            </p>
          </div>
          <form action={deconnecter}>
            <button type="submit" className="min-h-10 w-full rounded-md px-2 text-left text-sm text-nav-texte hover:bg-nav-survol hover:text-nav-actif">
              Se déconnecter
            </button>
          </form>
        </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barre du haut, ordinateur */}
        <header className="sans-impression hidden h-16 items-center justify-between border-b border-bordure bg-surface px-10 lg:flex">
          <p className="text-[13px] text-texte-doux first-letter:uppercase">{formaterJourComplet(aujourdhui())}</p>
          <div className="flex items-center gap-3">
            <div className="text-right leading-4">
              <p className="text-[13px] font-medium">{nomAgence}</p>
              <p className="text-xs text-texte-doux">{email}</p>
            </div>
            <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-nav-fond font-serif text-[13px] font-semibold tracking-wide text-or">
              {initiales(email)}
            </span>
          </div>
        </header>

        {/* Barre du haut, téléphone */}
        <header className="sans-impression flex h-14 items-center justify-between border-b border-or bg-nav-fond px-4 lg:hidden">
          <Link href="/tableau-de-bord" className="rounded-md">
            <Logo inverse />
          </Link>
          <div className="flex items-center">
            <Link href="/tableau-de-bord/parametres" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-nav-texte hover:bg-nav-survol hover:text-nav-actif">
              Paramètres
            </Link>
            <form action={deconnecter}>
              <button type="submit" className="min-h-11 rounded-md px-3 text-sm text-nav-texte hover:bg-nav-survol hover:text-nav-actif">
                Quitter
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-14">{children}</main>
      </div>
      <NavigationBas />
    </div>
  );
}

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";
import { exigerAdmin } from "@/lib/admin";
import { deconnecter } from "@/app/(auth)/actions";
import { NavigationAdmin, NavigationAdminBas } from "./_composants/navigation";


function BadgeAdmin({ inverse = false }: { inverse?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-1.5 py-px text-[10px] leading-4 font-semibold tracking-[0.12em] uppercase ${
        inverse ? "border-or text-or" : "border-or-texte text-or-texte"
      }`}
    >
      Admin
    </span>
  );
}

/** Porte n° 2 : non-admin → 404 (la page ne révèle pas que /admin existe). */
export default async function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  const { utilisateur } = await exigerAdmin();

  return (
    <div className="flex min-h-full flex-1">
      <aside className="hidden w-62 shrink-0 border-r border-or/60 bg-nav-fond text-nav-texte lg:block">
        <div className="sticky top-0 flex h-dvh flex-col px-4 pt-7 pb-5">
          <Link href="/admin" className="flex items-center gap-2.5 rounded-md px-2">
            <Logo inverse />
          </Link>
          <div className="mt-3 px-2">
            <BadgeAdmin inverse />
          </div>
          <div className="mt-8 flex-1">
            <NavigationAdmin />
          </div>
          <div className="space-y-1 border-t border-nav-bordure pt-4">
            <p className="truncate px-2 pb-2 text-xs text-nav-texte">{utilisateur.email}</p>
            <Link href="/tableau-de-bord" className="flex min-h-10 items-center gap-2 rounded-md px-2 text-sm text-nav-texte hover:bg-nav-survol hover:text-nav-actif">
              <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
              Mon agence
            </Link>
            <form action={deconnecter}>
              <button type="submit" className="min-h-10 w-full rounded-md px-2 text-left text-sm text-nav-texte hover:bg-nav-survol hover:text-nav-actif">
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-or bg-nav-fond px-4 lg:hidden">
          <Link href="/admin" className="flex items-center gap-2.5 rounded-md">
            <Logo inverse />
            <BadgeAdmin inverse />
          </Link>
          <Link href="/tableau-de-bord" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm text-nav-texte hover:bg-nav-survol hover:text-nav-actif">
            Mon agence
          </Link>
        </header>
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-14">{children}</main>
      </div>
      <NavigationAdminBas />
    </div>
  );
}

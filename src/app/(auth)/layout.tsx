import Link from "next/link";
import { Logo } from "@/components/logo";
import { VisuelImmobilier } from "@/components/visuel-immobilier";
import { visuels } from "@/config/visuels";

export default function LayoutAuth({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1">
      <div className="hidden w-[46%] max-w-[720px] shrink-0 border-r border-or/60 lg:block">
        <VisuelImmobilier visuel={visuels.connexion} className="sticky top-0 h-dvh" sizes="46vw" priorite />
      </div>
      <div className="flex flex-1 flex-col items-center px-5 py-10 sm:py-16">
        <Link href="/" aria-label="Accueil Sall Immobilier" className="mb-10">
          <Logo />
        </Link>
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </main>
  );
}

import Link from "next/link";
import { Logo } from "@/components/logo";
import { bouton } from "@/components/ui/classes";
import { site } from "@/config/site";

export default function LayoutSite({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="border-b border-bordure bg-fond">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-5">
          <Link href="/" aria-label="Accueil Sall Immobilier">
            <Logo />
          </Link>
          <nav className="flex shrink-0 items-center gap-1 text-sm">
            <Link href="/tarifs" className={`${bouton.discret} max-sm:hidden`}>
              Tarifs
            </Link>
            <Link href="/connexion" className={`${bouton.discret} max-sm:px-3`}>
              Connexion
            </Link>
            <Link href="/inscription" className={`${bouton.principal} max-sm:px-3 max-[400px]:hidden`}>
              Essayer
            </Link>
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-bordure">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm sm:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-texte-doux">{site.slogan}.</p>
          </div>
          <nav aria-label="Liens" className="flex flex-col gap-2 text-texte-doux">
            <Link href="/tarifs" className="hover:text-texte">Tarifs</Link>
            <Link href="/inscription" className="hover:text-texte">Créer un compte</Link>
            <Link href="/connexion" className="hover:text-texte">Connexion</Link>
          </nav>
          <nav aria-label="Informations légales" className="flex flex-col gap-2 text-texte-doux">
            <Link href="/mentions-legales" className="hover:text-texte">Mentions légales</Link>
            <Link href="/confidentialite" className="hover:text-texte">Confidentialité</Link>
            <Link href="/conditions" className="hover:text-texte">Conditions d&apos;utilisation</Link>
            <span>Contact : {site.contact}</span>
          </nav>
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-texte-doux">
          © {new Date().getFullYear()} {site.nom} · {site.pays}
        </p>
      </footer>
    </>
  );
}

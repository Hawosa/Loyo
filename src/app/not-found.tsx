import Link from "next/link";
import { Logo } from "@/components/logo";
import { bouton } from "@/components/ui/classes";

export default function PageIntrouvable() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <Logo />
      <h1 className="text-2xl font-semibold">Page introuvable</h1>
      <p className="text-texte-doux">Cette adresse n&apos;existe pas ou plus.</p>
      <Link href="/" className={bouton.secondaire}>
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}

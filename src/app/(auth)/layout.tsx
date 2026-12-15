import Link from "next/link";
import { Logo } from "@/components/logo";

export default function LayoutAuth({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center px-5 py-10 sm:py-16">
      <Link href="/" aria-label="Accueil Sall Immobilier" className="mb-10">
        <Logo />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}

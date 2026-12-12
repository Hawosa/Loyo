import Link from "next/link";
import { Logo } from "@/components/logo";

export default function LayoutAcces({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col items-center px-4 py-10">
      <Link href="/" className="mb-8 inline-flex min-h-11 items-center" aria-label="Loyo, accueil">
        <Logo />
      </Link>
      <main className="w-full max-w-sm">{children}</main>
    </div>
  );
}

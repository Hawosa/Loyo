import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Pages réservées aux agences connectées.
const PROTEGEES = ["/tableau-de-bord"];
// Pages d'accès : une agence déjà connectée va directement à son espace.
const ACCES = ["/connexion", "/inscription"];

export async function proxy(request: NextRequest) {
  let reponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !cle) return reponse;

  const supabase = createServerClient(url, cle, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(aEcrire, entetes) {
        aEcrire.forEach(({ name, value }) => request.cookies.set(name, value));
        reponse = NextResponse.next({ request });
        aEcrire.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
        Object.entries(entetes ?? {}).forEach(([k, v]) => reponse.headers.set(k, v));
      },
    },
  });

  // Rafraîchit la session si besoin. Ne rien mettre entre la création du client et cet appel.
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims?.sub);
  const chemin = request.nextUrl.pathname;

  if (!connecte && PROTEGEES.some((p) => chemin === p || chemin.startsWith(`${p}/`))) {
    const cible = request.nextUrl.clone();
    cible.pathname = "/connexion";
    cible.search = "";
    return NextResponse.redirect(cible);
  }

  if (connecte && ACCES.includes(chemin)) {
    const cible = request.nextUrl.clone();
    cible.pathname = "/tableau-de-bord";
    cible.search = "";
    return NextResponse.redirect(cible);
  }

  return reponse;
}

export const config = {
  // Le rapport propriétaire (/rapport/...) et le site public restent ouverts :
  // le proxy y rafraîchit seulement la session, sans rien bloquer.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

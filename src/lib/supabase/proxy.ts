import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/database.types";

// /admin : la connexion est exigée ici ; le droit admin est vérifié dans le layout et chaque action.
const ROUTES_PROTEGEES = ["/tableau-de-bord", "/admin", "/nouveau-mot-de-passe"];
// Dernière activité : au plus une écriture toutes les 5 minutes (petit cookie témoin).
const COOKIE_ACTIVITE = "sall-activite";
const ROUTES_INVITE = ["/connexion", "/inscription"];

export async function rafraichirSession(requete: NextRequest) {
  let reponse = NextResponse.next({ request: requete });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !cle) return reponse;

  const supabase = createServerClient<Database>(url, cle, {
    cookies: {
      getAll() {
        return requete.cookies.getAll();
      },
      setAll(aEcrire, entetes) {
        aEcrire.forEach(({ name, value }) => requete.cookies.set(name, value));
        reponse = NextResponse.next({ request: requete });
        aEcrire.forEach(({ name, value, options }) => reponse.cookies.set(name, value, options));
        Object.entries(entetes ?? {}).forEach(([k, v]) => reponse.headers.set(k, v));
      },
    },
  });

  // Ne rien mettre entre la création du client et getClaims().
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims?.sub);
  const chemin = requete.nextUrl.pathname;

  if (!connecte && ROUTES_PROTEGEES.some((r) => chemin === r || chemin.startsWith(`${r}/`))) {
    const cible = requete.nextUrl.clone();
    cible.pathname = "/connexion";
    cible.search = "";
    return NextResponse.redirect(cible);
  }

  if (connecte && !requete.cookies.has(COOKIE_ACTIVITE) && (chemin === "/tableau-de-bord" || chemin.startsWith("/tableau-de-bord/"))) {
    // La fonction SQL n'écrit que si la dernière activité date de plus de 5 minutes.
    await supabase.rpc("marquer_activite");
    reponse.cookies.set(COOKIE_ACTIVITE, "1", { maxAge: 300, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  }

  if (connecte && ROUTES_INVITE.includes(chemin)) {
    const cible = requete.nextUrl.clone();
    cible.pathname = "/tableau-de-bord";
    cible.search = "";
    return NextResponse.redirect(cible);
  }

  return reponse;
}

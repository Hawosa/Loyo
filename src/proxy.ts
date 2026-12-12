import type { NextRequest } from "next/server";
import { rafraichirSession } from "@/lib/supabase/proxy";

export async function proxy(requete: NextRequest) {
  return rafraichirSession(requete);
}

export const config = {
  // Tout sauf les fichiers statiques. /rapport/* passe ici mais reste public :
  // seul /tableau-de-bord exige une connexion (voir lib/supabase/proxy.ts).
  matcher: ["/((?!_next/static|_next/image|icon.svg|robots.txt|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};

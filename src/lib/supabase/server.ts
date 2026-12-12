import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/types";
import { envSupabase } from "./env";

/** Client Supabase côté serveur, au nom de la personne connectée (RLS appliquée). */
export async function creerClientServeur() {
  const magasin = await cookies();
  const { url, cle } = envSupabase();
  return createServerClient<Database>(url, cle, {
    cookies: {
      getAll() {
        return magasin.getAll();
      },
      setAll(aEcrire) {
        try {
          aEcrire.forEach(({ name, value, options }) => magasin.set(name, value, options));
        } catch {
          // Appelé depuis un Server Component : le proxy rafraîchit déjà la session.
        }
      },
    },
  });
}

import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { supabaseEnv } from "./env";

/** Client Supabase côté serveur (clé publique + session de l'utilisateur). Un par requête. */
export async function creerClientServeur() {
  const { url, cle } = supabaseEnv();
  const magasin = await cookies();
  return createServerClient<Database>(url, cle, {
    cookies: {
      getAll() {
        return magasin.getAll();
      },
      setAll(aEcrire) {
        try {
          aEcrire.forEach(({ name, value, options }) => magasin.set(name, value, options));
        } catch {
          // Appelé depuis un Server Component : le proxy rafraîchit la session.
        }
      },
    },
  });
}

import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { supabaseEnv } from "./env";

/** Client anonyme (clé publique, sans session) pour les pages publiques comme le rapport. */
export function creerClientPublic() {
  const { url, cle } = supabaseEnv();
  return createClient<Database>(url, cle, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

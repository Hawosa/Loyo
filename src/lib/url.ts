import "server-only";
import { headers } from "next/headers";

/** Adresse publique du site (pour fabriquer les liens de rapport). */
export async function urlSite(): Promise<string> {
  const fixe = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixe) return fixe.replace(/\/$/, "");
  const h = await headers();
  const hote = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (hote.startsWith("localhost") ? "http" : "https");
  return `${proto}://${hote}`;
}

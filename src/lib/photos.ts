import "server-only";
import type { creerClientServeur } from "@/lib/supabase/serveur";

type Client = Awaited<ReturnType<typeof creerClientServeur>>;

/** Espace de stockage privé des photos de biens (voir migration 0003). */
export const SEAU_PHOTOS = "photos-biens";
export const MAX_PHOTOS_PAR_BIEN = 12;
export const TAILLE_MAX_PHOTO = 5 * 1024 * 1024;
/** Durée de vie des liens temporaires vers les photos (secondes). */
const DUREE_LIEN = 60 * 60;

/**
 * Crée des liens temporaires (1 h) pour une liste de chemins.
 * Le seau est privé : sans ce lien signé, une photo n'est lisible par personne.
 */
export async function liensPhotos(
  supabase: Client,
  chemins: string[],
): Promise<Map<string, string>> {
  const liens = new Map<string, string>();
  if (!chemins.length) return liens;
  const { data } = await supabase.storage.from(SEAU_PHOTOS).createSignedUrls(chemins, DUREE_LIEN);
  for (const l of data ?? []) {
    if (l.path && l.signedUrl) liens.set(l.path, l.signedUrl);
  }
  return liens;
}

/** Reconnaît le format réel d'une image à ses premiers octets (on ne se fie pas au nom du fichier). */
export function formatImage(octets: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (octets.length < 12) return null;
  if (octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (octets[0] === 0x89 && octets[1] === 0x50 && octets[2] === 0x4e && octets[3] === 0x47)
    return { ext: "png", type: "image/png" };
  const riff = String.fromCharCode(...octets.slice(0, 4));
  const webp = String.fromCharCode(...octets.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

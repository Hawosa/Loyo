"use server";

import { revalidatePath } from "next/cache";
import { exigerUtilisateur } from "@/lib/auth";
import { formatImage, MAX_PHOTOS_PAR_BIEN, SEAU_PHOTOS, TAILLE_MAX_PHOTO } from "@/lib/photos";
import type { EtatAction } from "@/lib/types";
import { Erreurs, identifiant, messageErreurBase } from "@/lib/validation";

function rafraichir(bienId: string) {
  revalidatePath(`/tableau-de-bord/biens/${bienId}`);
  revalidatePath("/tableau-de-bord/biens");
}

/**
 * Ajoute une ou plusieurs photos à un bien.
 * Les photos sont réduites dans le navigateur avant l'envoi ; ici on revérifie
 * tout : bien de l'agence, nombre, taille et format réel du fichier.
 */
export async function ajouterPhotos(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const bienId = identifiant(fd, "bien_id", e, "Bien");
  if (!bienId) return e.etat();

  const fichiers = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!fichiers.length) return { ok: false, message: "Choisissez au moins une photo." };

  const [{ data: bien }, { count }] = await Promise.all([
    supabase.from("biens").select("id").eq("id", bienId).maybeSingle(),
    supabase.from("photos_biens").select("id", { count: "exact", head: true }).eq("bien_id", bienId),
  ]);
  if (!bien) return { ok: false, message: "Bien introuvable." };
  const place = MAX_PHOTOS_PAR_BIEN - (count ?? 0);
  if (place <= 0) {
    return { ok: false, message: `Ce bien a déjà ${MAX_PHOTOS_PAR_BIEN} photos. Supprimez-en une pour en ajouter.` };
  }
  const { data: principale } = await supabase
    .from("photos_biens")
    .select("id")
    .eq("bien_id", bienId)
    .eq("principale", true)
    .maybeSingle();

  let ajoutees = 0;
  let refusees = 0;
  let aCouverture = Boolean(principale);
  for (const fichier of fichiers.slice(0, place)) {
    if (fichier.size > TAILLE_MAX_PHOTO) {
      refusees++;
      continue;
    }
    const octets = new Uint8Array(await fichier.arrayBuffer());
    const format = formatImage(octets);
    if (!format) {
      refusees++;
      continue;
    }
    const chemin = `${bienId}/${crypto.randomUUID()}.${format.ext}`;
    const envoi = await supabase.storage
      .from(SEAU_PHOTOS)
      .upload(chemin, octets, { contentType: format.type, upsert: false });
    if (envoi.error) {
      refusees++;
      continue;
    }
    const { error } = await supabase
      .from("photos_biens")
      .insert({ bien_id: bienId, chemin, principale: !aCouverture });
    if (error) {
      // La fiche n'a pas pu être enregistrée : on ne laisse pas de fichier orphelin.
      await supabase.storage.from(SEAU_PHOTOS).remove([chemin]);
      refusees++;
      continue;
    }
    aCouverture = true;
    ajoutees++;
  }

  rafraichir(bienId);
  const horsLimite = Math.max(0, fichiers.length - place);
  if (!ajoutees) {
    return { ok: false, message: "Aucune photo n'a pu être ajoutée. Formats acceptés : JPEG, PNG, WebP, 5 Mo au plus." };
  }
  const details: string[] = [];
  if (refusees) details.push(`${refusees} refusée${refusees > 1 ? "s" : ""} (format ou taille)`);
  if (horsLimite) details.push(`${horsLimite} non ajoutée${horsLimite > 1 ? "s" : ""} : limite de ${MAX_PHOTOS_PAR_BIEN} photos`);
  return {
    ok: true,
    message: `${ajoutees} photo${ajoutees > 1 ? "s ajoutées" : " ajoutée"}.${details.length ? ` ${details.join(" ; ")}.` : ""}`,
  };
}

/** Choisit la photo de couverture (vignette de la liste des biens). */
export async function choisirCouverture(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const photoId = identifiant(fd, "photo_id", e, "Photo");
  if (!photoId) return e.etat();
  const { data: photo } = await supabase.from("photos_biens").select("id, bien_id").eq("id", photoId).maybeSingle();
  if (!photo) return { ok: false, message: "Photo introuvable." };

  const retrait = await supabase
    .from("photos_biens")
    .update({ principale: false })
    .eq("bien_id", photo.bien_id)
    .eq("principale", true);
  if (retrait.error) return { ok: false, message: messageErreurBase(retrait.error.code) };
  const { error } = await supabase.from("photos_biens").update({ principale: true }).eq("id", photo.id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  rafraichir(photo.bien_id);
  return { ok: true, message: "Photo de couverture choisie." };
}

/** Supprime une photo (fichier + fiche). Si c'était la couverture, la suivante prend sa place. */
export async function supprimerPhoto(_: EtatAction, fd: FormData): Promise<EtatAction> {
  const { supabase } = await exigerUtilisateur();
  const e = new Erreurs();
  const photoId = identifiant(fd, "photo_id", e, "Photo");
  if (!photoId) return e.etat();
  const { data: photo } = await supabase
    .from("photos_biens")
    .select("id, bien_id, chemin, principale")
    .eq("id", photoId)
    .maybeSingle();
  if (!photo) return { ok: false, message: "Photo introuvable." };

  const { error } = await supabase.from("photos_biens").delete().eq("id", photo.id);
  if (error) return { ok: false, message: messageErreurBase(error.code) };
  await supabase.storage.from(SEAU_PHOTOS).remove([photo.chemin]);

  if (photo.principale) {
    const { data: suivante } = await supabase
      .from("photos_biens")
      .select("id")
      .eq("bien_id", photo.bien_id)
      .order("cree_le")
      .limit(1)
      .maybeSingle();
    if (suivante) await supabase.from("photos_biens").update({ principale: true }).eq("id", suivante.id);
  }
  rafraichir(photo.bien_id);
  return { ok: true, message: "Photo supprimée." };
}

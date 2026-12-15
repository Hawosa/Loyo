"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { bouton, carte } from "@/components/ui/classes";
import type { EtatAction } from "@/lib/types";
import { ajouterPhotos, choisirCouverture, supprimerPhoto } from "../_actions/photos";

export type PhotoAffichee = { id: string; url: string; principale: boolean };

const COTE_MAX = 1600;
const QUALITE = 0.82;
const LOT_MAX = 3 * 1024 * 1024;

/**
 * Réduit une photo dans le navigateur (1600 px de côté au plus, JPEG) :
 * une photo de téléphone de 6 Mo devient ~400 Ko, l'envoi est rapide même en 4G.
 * Si le navigateur ne sait pas lire le fichier, on l'envoie tel quel : le serveur tranchera.
 */
async function reduire(fichier: File): Promise<Blob> {
  try {
    const image = await createImageBitmap(fichier, { imageOrientation: "from-image" });
    const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
    const largeur = Math.round(image.width * echelle);
    const hauteur = Math.round(image.height * echelle);
    const toile = document.createElement("canvas");
    toile.width = largeur;
    toile.height = hauteur;
    toile.getContext("2d")!.drawImage(image, 0, 0, largeur, hauteur);
    image.close();
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", QUALITE));
    return blob ?? fichier;
  } catch {
    return fichier;
  }
}

function Message({ etat }: { etat: EtatAction }) {
  if (!etat.message) return null;
  return (
    <p
      role={etat.ok ? "status" : "alert"}
      className={`rounded-lg px-3 py-2 text-sm ${etat.ok ? "bg-succes-doux text-succes" : "bg-danger-doux text-danger"}`}
    >
      {etat.message}
    </p>
  );
}

export function PhotosBien({
  bienId,
  nomBien,
  photos,
  max,
}: {
  bienId: string;
  nomBien: string;
  photos: PhotoAffichee[];
  max: number;
}) {
  const [etatAjout, setEtatAjout] = useState<EtatAction>({});
  const [ajoutEnCours, setAjoutEnCours] = useState(false);
  const [etatCouv, couvrir, couvEnCours] = useActionState(choisirCouverture, {});
  const [etatSuppr, supprimer, supprEnCours] = useActionState(supprimerPhoto, {});
  const [ouverte, setOuverte] = useState<number | null>(null);
  const router = useRouter();
  const entree = useRef<HTMLInputElement>(null);
  const visionneuse = useRef<HTMLDialogElement>(null);

  // La couverture d'abord, puis les autres dans l'ordre d'ajout.
  const triees = [...photos].sort((a, b) => Number(b.principale) - Number(a.principale));
  const occupe = ajoutEnCours || couvEnCours || supprEnCours;
  const restant = max - photos.length;
  const dernierMessage = [etatAjout, etatCouv, etatSuppr].find((e) => e.message && !e.ok) ?? etatAjout;

  useEffect(() => {
    const d = visionneuse.current;
    if (!d) return;
    if (ouverte !== null && !d.open) d.showModal();
    if (ouverte === null && d.open) d.close();
  }, [ouverte]);

  async function choisir(liste: FileList | null) {
    if (!liste?.length) return;
    setAjoutEnCours(true);
    setEtatAjout({});
    const choisis = Array.from(liste).slice(0, Math.max(restant, 0));
    // Envois par lots de 3 Mo au plus : la limite d'un envoi est de 4 Mo.
    let lot = new FormData();
    let taille = 0;
    const lots: FormData[] = [];
    for (const f of choisis) {
      const blob = await reduire(f);
      if (taille && taille + blob.size > LOT_MAX) {
        lots.push(lot);
        lot = new FormData();
        taille = 0;
      }
      lot.append("photos", blob, f.name.replace(/\.[^.]+$/, "") + (blob.type === "image/jpeg" ? ".jpg" : ""));
      taille += blob.size;
    }
    if (taille) lots.push(lot);

    const messages: string[] = [];
    let echec = false;
    for (const l of lots) {
      l.set("bien_id", bienId);
      try {
        const r = await ajouterPhotos({}, l);
        if (r.message) messages.push(r.message);
        if (!r.ok) echec = true;
      } catch {
        messages.push("L'envoi a échoué. Vérifiez votre connexion puis réessayez.");
        echec = true;
      }
    }
    if (entree.current) entree.current.value = "";
    setEtatAjout({ ok: !echec, message: messages.join(" ") });
    setAjoutEnCours(false);
    router.refresh();
  }

  function action(fn: (fd: FormData) => void, photoId: string) {
    const fd = new FormData();
    fd.set("photo_id", photoId);
    startTransition(() => fn(fd));
  }

  const photoOuverte = ouverte !== null ? triees[ouverte] : null;

  return (
    <section className={`${carte} mb-4 p-5`} aria-labelledby="titre-photos">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="titre-photos" className="font-semibold">
            Photos
          </h2>
          <p className="text-sm text-texte-doux">
            {photos.length} sur {max}. La photo de couverture apparaît dans la liste des biens.
          </p>
        </div>
        {restant > 0 ? (
          <>
            <input
              ref={entree}
              id="ajout-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              multiple
              className="sr-only"
              onChange={(e) => choisir(e.target.files)}
              disabled={occupe}
            />
            <label
              htmlFor="ajout-photos"
              className={`${bouton.secondaire} cursor-pointer ${occupe ? "pointer-events-none opacity-60" : ""}`}
            >
              {ajoutEnCours ? "Envoi en cours…" : "Ajouter des photos"}
            </label>
          </>
        ) : null}
      </div>

      <div className="mt-3">
        <Message etat={dernierMessage} />
      </div>

      {triees.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {triees.map((p, i) => (
            <li
              key={p.id}
              className={`group relative flex flex-col overflow-hidden rounded-md border border-bordure bg-surface-2 ${
                i === 0 ? "col-span-2 row-span-2" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => setOuverte(i)}
                className={`relative block w-full flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  i === 0 ? "aspect-[4/3] sm:aspect-auto" : "aspect-[4/3]"
                }`}
                aria-label={`Agrandir la photo ${i + 1} de ${nomBien}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire, pas d'optimisation */}
                <img src={p.url} alt={`${nomBien}, photo ${i + 1}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              </button>
              {p.principale ? (
                <span className="absolute left-2 top-2 rounded-sm border border-or bg-surface px-2 py-0.5 text-xs font-medium text-or-texte">
                  Couverture
                </span>
              ) : null}
              <div className="flex gap-1 border-t border-bordure bg-surface p-1">
                {!p.principale ? (
                  <button
                    type="button"
                    disabled={occupe}
                    onClick={() => action(couvrir, p.id)}
                    className={`${bouton.discret} min-h-9 flex-1 px-2 text-xs`}
                  >
                    Mettre en couverture
                  </button>
                ) : (
                  <span className="flex-1" />
                )}
                <button
                  type="button"
                  disabled={occupe}
                  onClick={() => {
                    if (window.confirm("Supprimer cette photo ? Cette action est définitive.")) action(supprimer, p.id);
                  }}
                  className={`${bouton.discret} min-h-9 px-2 text-xs text-danger hover:text-danger`}
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <label
          htmlFor="ajout-photos"
          className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-bordure-forte bg-surface-2 px-6 py-10 text-center hover:border-accent"
        >
          <span className="font-medium">Ajoutez les photos de ce bien</span>
          <span className="mt-1 text-sm text-texte-doux">
            Façade, pièces, vue… JPEG, PNG ou WebP. Les photos sont réduites automatiquement avant l&apos;envoi.
          </span>
        </label>
      )}

      <dialog
        ref={visionneuse}
        onClose={() => setOuverte(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOuverte(null);
        }}
        className="m-auto max-h-[92vh] w-[min(96vw,1100px)] overflow-hidden rounded-lg bg-texte p-0 backdrop:bg-voile"
        aria-label={`Photos de ${nomBien}`}
      >
        {photoOuverte ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- lien signé temporaire */}
            <img
              src={photoOuverte.url}
              alt={`${nomBien}, photo ${(ouverte ?? 0) + 1}`}
              className="max-h-[85vh] w-full object-contain"
            />
            <div className="flex items-center justify-between gap-2 bg-surface px-3 py-2 text-sm">
              <button
                type="button"
                className={bouton.discret}
                onClick={() => setOuverte((o) => ((o ?? 0) - 1 + triees.length) % triees.length)}
                disabled={triees.length < 2}
              >
                ← Précédente
              </button>
              <span className="chiffres text-texte-doux">
                {(ouverte ?? 0) + 1} / {triees.length}
              </span>
              <button
                type="button"
                className={bouton.discret}
                onClick={() => setOuverte((o) => ((o ?? 0) + 1) % triees.length)}
                disabled={triees.length < 2}
              >
                Suivante →
              </button>
              <button type="button" className={bouton.secondaire} onClick={() => setOuverte(null)}>
                Fermer
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}

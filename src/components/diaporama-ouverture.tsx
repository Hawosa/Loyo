"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Diapo = { src: string; alt: string };

/** Grande photo d'ouverture : les photos se succèdent en fondu, avec un zoom très lent. */
export function DiaporamaOuverture({ diapos, intervalle = 6500 }: { diapos: Diapo[]; intervalle?: number }) {
  const [actif, setActif] = useState(0);

  useEffect(() => {
    if (diapos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const minuteur = window.setInterval(() => setActif((i) => (i + 1) % diapos.length), intervalle);
    return () => window.clearInterval(minuteur);
  }, [actif, diapos.length, intervalle]);

  return (
    <>
      {diapos.map((d, i) => (
        <div
          key={d.src}
          aria-hidden={i !== actif}
          className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${i === actif ? "opacity-100" : "opacity-0"}`}
        >
          <Image
            src={d.src}
            alt={i === 0 ? d.alt : ""}
            fill
            sizes="100vw"
            priority={i === 0}
            className={`object-cover object-[50%_35%] ${i === actif ? "motion-safe:animate-zoom-lent" : ""}`}
          />
        </div>
      ))}
      {diapos.length > 1 ? (
        <div className="absolute right-5 bottom-6 z-10 flex gap-2 sm:right-8 sm:bottom-8">
          {diapos.map((d, i) => (
            <button
              key={d.src}
              type="button"
              onClick={() => setActif(i)}
              aria-label={`Afficher la photo ${i + 1}`}
              aria-current={i === actif}
              className="group flex h-6 items-center"
            >
              <span
                className={`block h-0.5 transition-all duration-500 ${i === actif ? "w-10 bg-or" : "w-5 bg-nav-actif/50 group-hover:bg-nav-actif/80"}`}
              />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

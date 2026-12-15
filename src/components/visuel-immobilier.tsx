import Image from "next/image";
import type { Visuel } from "@/config/visuels";

/** Décor de remplacement : une façade dessinée au filet or sur vert profond. */
function Facade() {
  const fenetres = [];
  for (let etage = 0; etage < 5; etage++) {
    for (let col = 0; col < 4; col++) {
      fenetres.push(<rect key={`${etage}-${col}`} x={128 + col * 40} y={150 + etage * 46} width="22" height="28" />);
    }
  }
  return (
    <svg viewBox="0 0 400 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className="absolute inset-0 h-full w-full">
      <g fill="none" className="stroke-or" strokeWidth="1" opacity="0.55">
        <path d="M96 120 200 60l104 60" />
        <rect x="108" y="120" width="184" height="360" />
        {fenetres}
        <path d="M184 480v-44h32v44" />
        <path d="M0 480h400" />
        <path d="M40 480V300h48v180M312 480V260h56v220" opacity="0.6" />
      </g>
    </svg>
  );
}

/** Emplacement photo : une vraie photo si elle existe, sinon le décor façade. */
export function VisuelImmobilier({
  visuel,
  className = "",
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priorite = false,
  legende,
}: {
  visuel: Visuel;
  className?: string;
  sizes?: string;
  priorite?: boolean;
  legende?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-nav-fond ${className}`}>
      {visuel ? (
        <Image src={visuel.src} alt={visuel.alt} fill sizes={sizes} priority={priorite} className="object-cover" />
      ) : (
        <Facade />
      )}
      {visuel?.credit ? (
        <p className="absolute right-0 bottom-0 m-2 rounded-sm bg-nav-fond/70 px-1.5 py-0.5 text-[10px] leading-3 text-nav-actif">
          {visuel.credit}
        </p>
      ) : null}
      {legende ? (
        <p className="absolute bottom-0 left-0 m-5 rounded-md bg-nav-fond/85 px-3 py-2 text-xs leading-4 text-nav-actif">{legende}</p>
      ) : null}
    </div>
  );
}

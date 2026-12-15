import type { ReactNode } from "react";

/** En-tête de page : surtitre or (facultatif), titre serif, phrase de situation, filet avec trait or. */
export function EnTete({
  titre,
  sousTitre,
  surtitre,
  actions,
}: {
  titre: ReactNode;
  sousTitre?: ReactNode;
  surtitre?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="relative mb-7 flex flex-col gap-4 border-b border-bordure pb-6 after:absolute after:-bottom-px after:left-0 after:h-0.5 after:w-14 after:bg-or sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {surtitre ? <p className="surtitre">{surtitre}</p> : null}
        <h1 className="mt-1.5 font-serif text-[28px] leading-[34px] font-medium tracking-[-0.01em] break-words first-letter:uppercase sm:text-[34px] sm:leading-10">
          {titre}
        </h1>
        {sousTitre ? <p className="mt-1.5 break-words text-texte-doux">{sousTitre}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

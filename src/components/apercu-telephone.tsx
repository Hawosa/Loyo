import { BadgeStatut } from "@/components/ui/badge-statut";
import { formaterMontant } from "@/lib/format";

const lignes = [
  { nom: "Mariama S.", bien: "Appt A2 · Mermoz", montant: 200000, statut: "en_retard", action: true },
  { nom: "Mamadou B.", bien: "Studio 4 · Sacré-Cœur", montant: 75000, statut: "en_retard", action: true },
  { nom: "Fatou S.", bien: "Appt B1 · Point E", montant: 50000, statut: "partielle", action: true },
  { nom: "Awa S.", bien: "Duplex · Ouakam", montant: 350000, statut: "a_venir", action: false },
  { nom: "Christian G.", bien: "Villa · Almadies", montant: 450000, statut: "payee", action: false },
];

/** Aperçu illustratif du tableau « Ce mois-ci » sur téléphone (données d'exemple). */
export function ApercuTelephone() {
  return (
    <figure className="mx-auto w-full max-w-[320px]">
      <div className="rounded-[2.2rem] border border-bordure-forte bg-surface p-2.5 shadow-sm">
        <div className="overflow-hidden rounded-[1.7rem] border border-bordure bg-fond">
          <div className="flex items-center justify-between px-4 pb-2 pt-4">
            <div>
              <p className="text-[11px] text-texte-doux">Kaya Immo</p>
              <p className="text-sm font-semibold">Ce mois-ci</p>
            </div>
            <p className="text-[11px] text-texte-doux">Décembre</p>
          </div>
          <div className="mx-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-bordure bg-bordure">
            <div className="bg-surface p-2.5">
              <p className="text-[10px] text-texte-doux">Encaissé</p>
              <p className="chiffres text-[13px] font-semibold text-succes">{formaterMontant(1180000)}</p>
            </div>
            <div className="bg-surface p-2.5">
              <p className="text-[10px] text-texte-doux">En retard · 2</p>
              <p className="chiffres text-[13px] font-semibold text-danger">{formaterMontant(275000)}</p>
            </div>
          </div>
          <ul className="mx-3 my-3 divide-y divide-bordure rounded-lg border border-bordure bg-surface">
            {lignes.map((l) => (
              <li key={l.nom} className="flex items-center justify-between gap-2 px-2.5 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium">{l.nom}</p>
                  <p className="truncate text-[10px] text-texte-doux">{l.bien}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="origin-right scale-90">
                    <BadgeStatut statut={l.statut} />
                  </span>
                  {l.action ? (
                    <span className="rounded-md bg-accent px-2 py-0.5 text-[10px] font-medium text-sur-accent">Relancer</span>
                  ) : (
                    <span className="chiffres text-[10px] text-texte-doux">{formaterMontant(l.montant)}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-texte-doux">Aperçu avec les données d&apos;exemple Kaya Immo.</figcaption>
    </figure>
  );
}

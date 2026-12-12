const styles: Record<string, { libelle: string; classe: string }> = {
  payee: { libelle: "Payé", classe: "bg-succes-doux text-succes" },
  partielle: { libelle: "Partiel", classe: "bg-alerte-doux text-alerte" },
  en_retard: { libelle: "En retard", classe: "bg-danger-doux text-danger" },
  a_venir: { libelle: "À venir", classe: "bg-surface-2 text-texte-doux" },
  vacant: { libelle: "Vacant", classe: "bg-surface-2 text-texte-doux" },
};

export function libelleStatut(statut: string | null | undefined) {
  return styles[statut ?? ""]?.libelle ?? "—";
}

export function BadgeStatut({ statut }: { statut: string | null | undefined }) {
  const s = styles[statut ?? ""] ?? { libelle: "—", classe: "bg-surface-2 text-texte-doux" };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${s.classe}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {s.libelle}
    </span>
  );
}

/** Classes partagées : un seul endroit pour le style des boutons et champs. */
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export const bouton = {
  principal: `${base} bg-accent text-sur-accent hover:bg-accent-survol`,
  secondaire: `${base} border border-bordure-forte bg-surface text-texte hover:bg-surface-2`,
  discret: `${base} text-texte-doux hover:bg-surface-2 hover:text-texte`,
  danger: `${base} border border-bordure-forte bg-surface text-danger hover:bg-danger-doux`,
};

export const champ =
  "block min-h-11 w-full rounded-md border border-bordure-forte bg-surface px-3 text-base text-texte placeholder:text-texte-doux focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 sm:text-sm";

export const carte = "rounded-lg border border-bordure bg-surface";

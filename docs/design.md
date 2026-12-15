# Sall Immobilier · design

Direction « la maison de gestion » : le sérieux d'un cabinet notarial, la clarté d'un registre comptable.
Premium par la retenue. Référence complète (jetons, typographie, règles) : design system
« Sall Immobilier » (artefact Claude), dont les valeurs sont reprises dans `src/app/globals.css`.

Principes : tableaux denses et lisibles, statuts écrits en toutes lettres (jamais la couleur seule),
chiffres alignés (`chiffres`), un seul accent (vert profond), l'or en filets uniquement, pas de dégradé,
des filets plutôt que des ombres.

## Palette

| Rôle | Jeton | Clair | Sombre |
|---|---|---|---|
| Vert profond | `accent`, `nav-fond` | #173F3A | #9CC5BB / #0F2A26 |
| Or champagne (décor) | `or` | #C5A46D | #C5A46D |
| Or lisible (texte) | `or-texte` | #8A6A35 | #D2B583 |
| Blanc cassé | `fond` | #F6F5F1 | #111715 |
| Noir doux | `texte` | #242B29 | #EEEDE8 |

## Contrastes mesurés (WCAG, AA = 4,5 minimum)

| Paire | Clair | Sombre |
|---|---|---|
| texte / fond | 13,2 | 15,5 |
| texte-doux / fond | 5,3 | 7,2 (sur surface) |
| accent / fond | 10,6 | 8,8 (sur surface) |
| sur-accent / accent (boutons) | 10,6 | 9,1 |
| or-texte / fond | 4,6 | 8,5 |
| or / nav-fond (décor) | 4,9 | 6,5 |
| nav-texte / nav-fond | 6,6 | 8,7 |
| succes / succes-doux (Payé) | 6,5 | 7,2 |
| alerte / alerte-doux (Partiel) | 5,1 | 7,1 |
| danger / danger-doux (En retard) | 5,5 | 6,8 |

L'or champagne pur sur fond clair ne fait que 2,2 : jamais en texte.

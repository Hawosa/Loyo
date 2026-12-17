import type { CompteAdmin } from "@/lib/admin";
import { derniereVue, ETATS, etatAbonnement, type Etat } from "@/lib/abonnement";

export const TRIS = [
  { id: "inscription", libelle: "Inscription récente" },
  { id: "connexion", libelle: "Dernière connexion" },
  { id: "nom", libelle: "Nom (A → Z)" },
  { id: "fin", libelle: "Fin d'abonnement" },
] as const;

export type Filtres = { q: string; etat: Etat | ""; plan: string; tri: (typeof TRIS)[number]["id"]; page: number };

const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function lireFiltres(p: Record<string, string | string[] | undefined>): Filtres {
  const etat = un(p.etat);
  const tri = un(p.tri);
  const page = Number.parseInt(un(p.page), 10);
  return {
    q: un(p.q).trim().slice(0, 80),
    etat: (ETATS as readonly string[]).includes(etat) ? (etat as Etat) : "",
    plan: /^[a-z_]{2,30}$/.test(un(p.plan)) ? un(p.plan) : "",
    tri: TRIS.some((t) => t.id === tri) ? (tri as Filtres["tri"]) : "inscription",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

export function versParams(f: Partial<Filtres>) {
  const s = new URLSearchParams();
  if (f.q) s.set("q", f.q);
  if (f.etat) s.set("etat", f.etat);
  if (f.plan) s.set("plan", f.plan);
  if (f.tri && f.tri !== "inscription") s.set("tri", f.tri);
  if (f.page && f.page > 1) s.set("page", String(f.page));
  return s.toString();
}

export type CompteAvecEtat = CompteAdmin & { etat: Etat; vu: string | null };

/** Recherche (nom, e-mail, téléphone), filtres (état, plan) et tri. */
export function filtrer(comptes: CompteAdmin[], f: Filtres, maintenant = Date.now()): CompteAvecEtat[] {
  const q = f.q.toLowerCase();
  const qChiffres = f.q.replace(/\D/g, "");
  const liste = comptes
    .map((c) => ({ ...c, etat: etatAbonnement(c.statut, c.fin, maintenant), vu: derniereVue(c.derniere_connexion, c.derniere_activite) }))
    .filter((c) => {
      if (f.etat && c.etat !== f.etat) return false;
      if (f.plan && c.plan_id !== f.plan) return false;
      if (!q) return true;
      return (
        (c.nom_agence ?? "").toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (qChiffres.length >= 3 && (c.telephone ?? "").replace(/\D/g, "").includes(qChiffres))
      );
    });
  const t = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);
  liste.sort((a, b) => {
    switch (f.tri) {
      case "connexion":
        return t(b.vu) - t(a.vu);
      case "nom":
        return (a.nom_agence ?? a.email ?? "").localeCompare(b.nom_agence ?? b.email ?? "", "fr");
      case "fin":
        return t(a.fin) - t(b.fin);
      default:
        return t(b.inscrit_le) - t(a.inscrit_le);
    }
  });
  return liste;
}

export const PAR_PAGE = 25;

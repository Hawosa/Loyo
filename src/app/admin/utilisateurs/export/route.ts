import { notFound } from "next/navigation";
import { lireComptes, verifierAdmin } from "@/lib/admin";
import { LIBELLES_ETAT } from "@/lib/abonnement";
import { filtrer, lireFiltres } from "../filtres";

/** Export CSV de la liste filtrée. Même porte que les pages : non-admin → 404. */
export async function GET(requete: Request) {
  if (!(await verifierAdmin())) notFound();
  const params = Object.fromEntries(new URL(requete.url).searchParams);
  const liste = filtrer(await lireComptes(), lireFiltres(params));

  // Point-virgule (Excel en français) ; on neutralise les formules (=, +, -, @).
  const cellule = (v: string | number | null | undefined) => {
    let t = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return `"${t.replace(/"/g, '""')}"`;
  };
  const entete = ["Agence", "E-mail", "Téléphone", "Inscription", "Dernière connexion", "Plan", "Abonnement", "Fin d'abonnement", "Biens"];
  const lignes = liste.map((c) =>
    [c.nom_agence, c.email, c.telephone, c.inscrit_le.slice(0, 10), c.vu?.slice(0, 16).replace("T", " ") ?? "", c.plan_nom, LIBELLES_ETAT[c.etat], c.fin?.slice(0, 10) ?? "", c.nb_biens]
      .map(cellule)
      .join(";"),
  );
  const csv = "\uFEFF" + [entete.map(cellule).join(";"), ...lignes].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="utilisateurs-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

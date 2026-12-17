"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BadgeCheck, CalendarPlus, PauseCircle, Repeat } from "lucide-react";
import { bouton, champ } from "@/components/ui/classes";
import type { EtatAction } from "@/lib/types";
import { activer, changerPlan, prolonger, suspendre } from "../actions";

type PlanSimple = { id: string; nom: string; prix: number | null };
type Action = (etat: EtatAction, fd: FormData) => Promise<EtatAction>;

const fcfa = (n: number | null) =>
  n === null ? "sur devis" : `${new Intl.NumberFormat("fr-FR").format(n).replace(/\s/g, "\u00a0")}\u00a0FCFA`;

/** Fenêtre de confirmation (balise <dialog> native : clavier, Échap et focus gérés). */
function Fenetre({
  libelle,
  Icone,
  titre,
  explication,
  action,
  userId,
  variante = "secondaire",
  confirmer,
  children,
}: {
  libelle: string;
  Icone: typeof BadgeCheck;
  titre: string;
  explication: React.ReactNode;
  action: Action;
  userId: string;
  variante?: "principal" | "secondaire" | "danger";
  confirmer: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [etat, envoyer, enCours] = useActionState(action, {});
  const [ouverte, setOuverte] = useState(false);

  useEffect(() => {
    if (etat.ok) ref.current?.close();
  }, [etat]);

  return (
    <>
      <button
        type="button"
        className={`${bouton[variante]} w-full sm:w-auto`}
        onClick={() => {
          setOuverte(true);
          ref.current?.showModal();
        }}
      >
        <Icone size={18} strokeWidth={1.75} aria-hidden="true" />
        {libelle}
      </button>
      {etat.ok && etat.message && !ouverte ? (
        <p role="status" className="text-sm text-succes sm:basis-full">{etat.message}</p>
      ) : null}
      <dialog
        ref={ref}
        onClose={() => setOuverte(false)}
        aria-labelledby={`titre-${libelle}-${userId}`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-bordure bg-surface p-0 text-texte backdrop:bg-voile/60"
      >
        <form action={envoyer} className="space-y-4 p-5">
          <input type="hidden" name="user_id" value={userId} />
          <h2 id={`titre-${libelle}-${userId}`} className="font-serif text-xl font-medium">{titre}</h2>
          <div className="space-y-2 text-texte-doux">{explication}</div>
          {children}
          {etat.message && !etat.ok ? (
            <p role="alert" className="text-sm text-danger">{etat.message}</p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" className={bouton.secondaire} onClick={() => ref.current?.close()}>
              Annuler
            </button>
            <button type="submit" disabled={enCours} className={variante === "danger" ? bouton.danger : bouton.principal}>
              {enCours ? "Un instant…" : confirmer}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function ChampErreur({ etat, nom }: { etat: EtatAction; nom: string }) {
  const e = etat.erreurs?.[nom];
  return e ? <p className="mt-1 text-sm text-danger">{e}</p> : null;
}

/** Les 4 actions d'abonnement. Chaque Server Action revérifie le droit admin. */
export function ActionsAbonnement({
  userId,
  nom,
  planId,
  plans,
}: {
  userId: string;
  nom: string;
  planId: string | null;
  plans: PlanSimple[];
}) {
  const payants = plans.filter((p) => (p.prix ?? 0) > 0);
  const agence = payants.find((p) => p.id === "agence") ?? payants[0];
  const [etatActiver, setEtatActiver] = useState<EtatAction>({});

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <Fenetre
        libelle="Activer 30 jours"
        Icone={BadgeCheck}
        variante="principal"
        userId={userId}
        titre={`Activer ${nom} pour 30 jours`}
        confirmer="Activer et noter le paiement"
        action={async (e, fd) => {
          const r = await activer(e, fd);
          setEtatActiver(r);
          return r;
        }}
        explication={
          <>
            <p>
              L&apos;abonnement passe <strong className="text-texte">Actif</strong> à partir d&apos;aujourd&apos;hui, pour 30 jours.
            </p>
            <p>Un paiement « manuel » est enregistré avec la référence ci-dessous, et l&apos;action est notée au journal.</p>
          </>
        }
      >
        <div>
          <label htmlFor={`plan-${userId}`} className="mb-1 block text-sm font-medium">Plan</label>
          <select id={`plan-${userId}`} name="plan_id" defaultValue={agence?.id} className={champ}>
            {payants.map((p) => (
              <option key={p.id} value={p.id}>{p.nom} · {fcfa(p.prix)} / mois</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`ref-${userId}`} className="mb-1 block text-sm font-medium">Référence du paiement (obligatoire)</label>
          <input id={`ref-${userId}`} name="reference" required minLength={2} maxLength={80} autoComplete="off" placeholder="Ex. : n° de transaction Wave" className={champ} />
          <ChampErreur etat={etatActiver} nom="reference" />
        </div>
      </Fenetre>

      <Fenetre
        libelle="Prolonger de 30 jours"
        Icone={CalendarPlus}
        userId={userId}
        titre={`Prolonger ${nom} de 30 jours`}
        confirmer="Prolonger"
        action={prolonger}
        explication={
          <p>
            30 jours sont ajoutés à la date de fin actuelle (ou à aujourd&apos;hui si elle est passée). Aucun paiement n&apos;est enregistré. Un abonnement suspendu redevient actif.
          </p>
        }
      >
        <div>
          <label htmlFor={`motif-p-${userId}`} className="mb-1 block text-sm font-medium">Motif (facultatif)</label>
          <input id={`motif-p-${userId}`} name="motif" maxLength={200} className={champ} placeholder="Ex. : geste commercial" />
        </div>
      </Fenetre>

      <Fenetre
        libelle="Changer de plan"
        Icone={Repeat}
        userId={userId}
        titre={`Changer le plan de ${nom}`}
        confirmer="Changer le plan"
        action={changerPlan}
        explication={<p>La date de fin ne change pas. Aucun paiement n&apos;est enregistré.</p>}
      >
        <div>
          <label htmlFor={`nouveau-plan-${userId}`} className="mb-1 block text-sm font-medium">Nouveau plan</label>
          <select id={`nouveau-plan-${userId}`} name="plan_id" defaultValue={planId ?? undefined} className={champ}>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.nom} · {fcfa(p.prix)}{p.prix ? " / mois" : ""}</option>
            ))}
          </select>
        </div>
      </Fenetre>

      <Fenetre
        libelle="Suspendre"
        Icone={PauseCircle}
        variante="danger"
        userId={userId}
        titre={`Suspendre ${nom}`}
        confirmer="Suspendre"
        action={suspendre}
        explication={
          <p>
            L&apos;abonnement passe <strong className="text-texte">Inactif</strong>. Les données du client sont conservées. « Activer » ou « Prolonger » le rétablit.
          </p>
        }
      >
        <div>
          <label htmlFor={`motif-s-${userId}`} className="mb-1 block text-sm font-medium">Motif (facultatif)</label>
          <input id={`motif-s-${userId}`} name="motif" maxLength={200} className={champ} placeholder="Ex. : impayé" />
        </div>
      </Fenetre>
    </div>
  );
}

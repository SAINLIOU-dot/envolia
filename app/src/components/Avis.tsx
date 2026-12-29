"use client";

import { useActionState, useState } from "react";
import type { EtatFormulaire } from "@/lib/actions";
import { actionDeposerAvis } from "@/lib/actions-client";
import BadgeRole from "@/components/BadgeRole";
import { IconeEtoile } from "@/components/Icones";

/** Étoiles d'affichage d'une note (1-5), lecture seule. */
export function Etoiles({ note }: { note: number }) {
  const pleines = Math.round(note);
  return (
    <span aria-label={`Note ${note.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} sur 5`}>
      <span aria-hidden="true" className="d-inline-flex gap-1 align-middle">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={n <= pleines ? "text-warning" : "text-body-tertiary"}>
            <IconeEtoile taille={16} rempli={n <= pleines} />
          </span>
        ))}
      </span>
    </span>
  );
}

/** Résumé honnête : moyenne réelle, ou « aucun avis » sans note fictive. */
export function ResumeAvis({
  moyenne,
  nombre,
}: {
  moyenne: number | null;
  nombre: number;
}) {
  if (moyenne === null || nombre === 0) {
    return <span className="text-body-secondary">Aucun avis pour l&apos;instant</span>;
  }
  return (
    <span>
      <Etoiles note={moyenne} />{" "}
      <strong>{moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}/5</strong>{" "}
      <span className="text-body-secondary">
        {`(${nombre} avis)`}
      </span>
    </span>
  );
}

type AvisAffiche = {
  id: string;
  note: number;
  commentaire: string | null;
  createdAt: Date;
  author: { prenom: string | null; nom: string | null; role: string };
  product?: { nom: string } | null;
};

export function ListeAvis({ avis }: { avis: AvisAffiche[] }) {
  if (avis.length === 0) {
    return (
      <p className="text-body-secondary mb-0">
        Aucun avis pour l&apos;instant. Les appréciations des clients
        s&apos;afficheront ici.
      </p>
    );
  }
  return (
    <ul className="list-group list-group-flush">
      {avis.map((a) => (
        <li key={a.id} className="list-group-item px-0">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Etoiles note={a.note} />
            <strong>
              {[a.author.prenom, a.author.nom].filter(Boolean).join(" ") || "Client Envolia"}
            </strong>
            <BadgeRole role={a.author.role} />
            <small className="text-body-secondary">
              {new Date(a.createdAt).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}
              {a.product ? ` · sur « ${a.product.nom} »` : a.product === null ? " · sur un produit retiré" : ""}
            </small>
          </div>
          {a.commentaire && <p className="mb-0 mt-1">{a.commentaire}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Formulaire d'avis : étoiles cliquables, client connecté uniquement. */
export function FormulaireAvis({ produitId }: { produitId: string }) {
  const [note, setNote] = useState(5);
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    actionDeposerAvis.bind(null, produitId),
    {},
  );
  return (
    <form action={formAction} className="card border-0 bg-body-tertiary">
      <div className="card-body">
        <h3 className="h6 fw-bold">Donner votre avis</h3>
        {etat.erreur && <div className="alert alert-danger py-2">{etat.erreur}</div>}
        <div className="mb-2" role="radiogroup" aria-label="Votre note">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`btn btn-sm ${n <= note ? "btn-warning" : "btn-outline-secondary"} me-1`}
              aria-pressed={note === n}
              aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
              onClick={() => setNote(n)}
            >
              <IconeEtoile taille={18} rempli={n <= note} />
            </button>
          ))}
          <input type="hidden" name="note" value={note} />
        </div>
        <label className="form-label" htmlFor={`commentaire-${produitId}`}>
          Votre commentaire (optionnel)
        </label>
        <textarea
          id={`commentaire-${produitId}`}
          name="commentaire"
          className="form-control mb-3"
          rows={3}
          maxLength={1000}
          placeholder="Qualité, livraison, service…"
        />
        <button type="submit" className="btn btn-primary" disabled={enCours}>
          {enCours ? "Envoi…" : "Publier mon avis"}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import type { EtatFormulaire } from "@/lib/actions";
import { enregistrerLivraison } from "@/lib/actions-livraison-promo";

function euros(cents: number | null): string {
  if (cents === null || cents === 0) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** Réglages livraison et retours de la boutique (dashboard vendeur). */
export default function LivraisonForm({
  fraisPortCents,
  francoSeuilCents,
  delaiExpeditionJours,
  politiqueRetours,
  slug,
}: {
  fraisPortCents: number;
  francoSeuilCents: number | null;
  delaiExpeditionJours: number;
  politiqueRetours: string;
  slug: string;
}) {
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    async (e, fd) => {
      const r = await enregistrerLivraison(e, fd);
      if (!r.erreur) setEnregistre(true);
      return r;
    },
    {},
  );
  const [enregistre, setEnregistre] = useState(false);
  const err = (champ: string) => etat.erreursChamps?.[champ];

  return (
    <form action={formAction} noValidate onChange={() => setEnregistre(false)}>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      {enregistre && !etat.erreur && (
        <div className="alert alert-success">
          Livraison et retours enregistrés.{" "}
          <a href={`/boutique/${slug}`} className="alert-link">
            Voir ma vitrine publique
          </a>
        </div>
      )}
      <div className="row g-3">
        <div className="col-md-4">
          <label htmlFor="fraisPort" className="form-label">
            Frais de port forfaitaires (€)
          </label>
          <input
            id="fraisPort"
            name="fraisPort"
            className={`form-control${err("fraisPort") ? " is-invalid" : ""}`}
            inputMode="decimal"
            defaultValue={euros(fraisPortCents)}
            placeholder="4,90 — vide ou 0 = offerte"
          />
          {err("fraisPort") && <div className="invalid-feedback">{err("fraisPort")}</div>}
        </div>
        <div className="col-md-4">
          <label htmlFor="francoSeuil" className="form-label">
            Livraison offerte dès (€ d&apos;achat)
          </label>
          <input
            id="francoSeuil"
            name="francoSeuil"
            className={`form-control${err("francoSeuil") ? " is-invalid" : ""}`}
            inputMode="decimal"
            defaultValue={euros(francoSeuilCents)}
            placeholder="50 — vide = pas de franco"
          />
          {err("francoSeuil") && (
            <div className="invalid-feedback">{err("francoSeuil")}</div>
          )}
        </div>
        <div className="col-md-4">
          <label htmlFor="delaiExpeditionJours" className="form-label">
            Délai d&apos;expédition (jours)
          </label>
          <input
            id="delaiExpeditionJours"
            name="delaiExpeditionJours"
            type="number"
            min="0"
            max="60"
            className={`form-control${err("delaiExpeditionJours") ? " is-invalid" : ""}`}
            defaultValue={delaiExpeditionJours}
          />
          {err("delaiExpeditionJours") && (
            <div className="invalid-feedback">{err("delaiExpeditionJours")}</div>
          )}
        </div>
        <div className="col-12">
          <label htmlFor="politiqueRetours" className="form-label">
            Politique de retours (affichée sur la vitrine et les fiches produit)
          </label>
          <textarea
            id="politiqueRetours"
            name="politiqueRetours"
            className={`form-control${err("politiqueRetours") ? " is-invalid" : ""}`}
            rows={3}
            defaultValue={politiqueRetours}
            placeholder="Retours acceptés sous 14 jours, article non utilisé, frais de retour à la charge du client…"
          />
          {err("politiqueRetours") && (
            <div className="invalid-feedback">{err("politiqueRetours")}</div>
          )}
        </div>
      </div>
      <button type="submit" className="btn btn-primary btn-lg mt-3" disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer la livraison"}
      </button>
    </form>
  );
}

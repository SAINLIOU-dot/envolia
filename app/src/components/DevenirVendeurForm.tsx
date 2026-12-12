"use client";

import { useActionState } from "react";
import { devenirVendeur, type EtatFormulaire } from "@/lib/actions";

const etatInitial: EtatFormulaire = {};

export default function DevenirVendeurForm() {
  const [etat, action, enCours] = useActionState(devenirVendeur, etatInitial);
  const err = etat.erreursChamps ?? {};

  return (
    <form action={action} noValidate>
      {etat.erreur && (
        <div className="alert alert-danger" role="alert">
          {etat.erreur}
        </div>
      )}
      <div className="mb-3">
        <label htmlFor="boutique" className="form-label">Nom de votre boutique</label>
        <input id="boutique" name="boutique" className={`form-control${err.boutique ? " is-invalid" : ""}`} autoComplete="organization" required />
        {err.boutique && <div className="invalid-feedback d-block">{err.boutique}</div>}
      </div>
      <div className="mb-3">
        <label htmlFor="siret" className="form-label">SIRET (France)</label>
        <input id="siret" name="siret" inputMode="numeric" pattern="[0-9 ]{14,17}" placeholder="14 chiffres" className={`form-control${err.siret ? " is-invalid" : ""}`} required />
        <div className="form-text">Votre vitrine sera créée à l&apos;adresse /boutique/votre-nom.</div>
        {err.siret && <div className="invalid-feedback d-block">{err.siret}</div>}
      </div>
      <button type="submit" className="btn btn-primary btn-lg" disabled={enCours}>
        {enCours ? "Création de la vitrine…" : "Ouvrir ma vitrine"}
      </button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { ajouterDomaine } from "@/lib/actions-domaine";
import type { EtatFormulaire } from "@/lib/actions";

export default function DomaineForm() {
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    ajouterDomaine,
    {},
  );
  return (
    <form action={formAction} noValidate>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      <label htmlFor="hostname" className="form-label">
        Votre domaine
      </label>
      <div className="d-flex flex-column flex-sm-row gap-2" style={{ maxWidth: "32rem" }}>
        <input
          id="hostname"
          name="hostname"
          type="text"
          className="form-control"
          required
          maxLength={253}
          placeholder="mon-atelier.fr"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary text-nowrap" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer mon domaine"}
        </button>
      </div>
      {etat.erreursChamps?.hostname && (
        <div className="invalid-feedback d-block">{etat.erreursChamps.hostname}</div>
      )}
      <div className="form-text">
        Vous devez déjà posséder ce domaine chez un registrar (OVH, Gandi…).
        Envolia ne l&apos;achète pas à votre place.
      </div>
    </form>
  );
}

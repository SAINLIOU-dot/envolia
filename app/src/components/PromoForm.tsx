"use client";

import { useActionState, useState } from "react";
import type { EtatFormulaire } from "@/lib/actions";
import { creerCodePromo } from "@/lib/actions-livraison-promo";

/** Création d'un code promo vendeur (pourcentage ou montant fixe). */
export default function PromoForm() {
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    creerCodePromo,
    {},
  );
  const [type, setType] = useState<"pourcentage" | "montant">("pourcentage");
  const err = (champ: string) => etat.erreursChamps?.[champ];

  return (
    <form action={formAction} noValidate>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      <div className="row g-3">
        <div className="col-md-3">
          <label htmlFor="code" className="form-label">Code</label>
          <input
            id="code"
            name="code"
            className={`form-control text-uppercase${err("code") ? " is-invalid" : ""}`}
            placeholder="BIENVENUE10"
            maxLength={20}
            required
          />
          {err("code") && <div className="invalid-feedback">{err("code")}</div>}
        </div>
        <div className="col-md-3">
          <label htmlFor="type" className="form-label">Type de remise</label>
          <select
            id="type"
            name="type"
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value as "pourcentage" | "montant")}
          >
            <option value="pourcentage">Pourcentage (%)</option>
            <option value="montant">Montant fixe (€)</option>
          </select>
        </div>
        <div className="col-md-2">
          <label htmlFor="valeur" className="form-label">
            {type === "pourcentage" ? "Remise (%)" : "Remise (€)"}
          </label>
          <input
            id="valeur"
            name="valeur"
            className={`form-control${err("valeur") ? " is-invalid" : ""}`}
            inputMode="decimal"
            placeholder={type === "pourcentage" ? "10" : "5,00"}
            required
          />
          {err("valeur") && <div className="invalid-feedback">{err("valeur")}</div>}
        </div>
        <div className="col-md-2">
          <label htmlFor="dateExpiration" className="form-label">
            Expire le (optionnel)
          </label>
          <input
            id="dateExpiration"
            name="dateExpiration"
            type="date"
            className={`form-control${err("dateExpiration") ? " is-invalid" : ""}`}
          />
          {err("dateExpiration") && (
            <div className="invalid-feedback">{err("dateExpiration")}</div>
          )}
        </div>
        <div className="col-md-2">
          <label htmlFor="utilisationMax" className="form-label">
            Utilisations max (optionnel)
          </label>
          <input
            id="utilisationMax"
            name="utilisationMax"
            type="number"
            min="1"
            className={`form-control${err("utilisationMax") ? " is-invalid" : ""}`}
            placeholder="100"
          />
          {err("utilisationMax") && (
            <div className="invalid-feedback">{err("utilisationMax")}</div>
          )}
        </div>
      </div>
      <button type="submit" className="btn btn-primary mt-3" disabled={enCours}>
        {enCours ? "Création…" : "Créer le code promo"}
      </button>
    </form>
  );
}

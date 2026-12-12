"use client";

import { useActionState, useState } from "react";
import { inscrire, type EtatFormulaire } from "@/lib/actions";

const etatInitial: EtatFormulaire = {};

export default function InscriptionForm() {
  const [etat, action, enCours] = useActionState(inscrire, etatInitial);
  const [profil, setProfil] = useState<"client" | "vendeur">("client");
  const vendeur = profil === "vendeur";
  const err = etat.erreursChamps ?? {};

  const champ = (nom: string) =>
    `form-control${err[nom] ? " is-invalid" : ""}`;

  return (
    <form action={action} noValidate>
      {etat.erreur && (
        <div className="alert alert-danger" role="alert">
          {etat.erreur}
        </div>
      )}
      <div className="row g-3">
        <div className="col-sm-6">
          <label htmlFor="prenom" className="form-label">Prénom</label>
          <input id="prenom" name="prenom" className={champ("prenom")} autoComplete="given-name" required />
          {err.prenom && <div className="invalid-feedback d-block">{err.prenom}</div>}
        </div>
        <div className="col-sm-6">
          <label htmlFor="nom" className="form-label">Nom</label>
          <input id="nom" name="nom" className={champ("nom")} autoComplete="family-name" required />
          {err.nom && <div className="invalid-feedback d-block">{err.nom}</div>}
        </div>
        <div className="col-12">
          <label htmlFor="email" className="form-label">Adresse e-mail</label>
          <input id="email" name="email" type="email" className={champ("email")} autoComplete="email" required />
          {err.email && <div className="invalid-feedback d-block">{err.email}</div>}
        </div>
        <div className="col-sm-6">
          <label htmlFor="motDePasse" className="form-label">Mot de passe</label>
          <input id="motDePasse" name="motDePasse" type="password" minLength={8} className={champ("motDePasse")} autoComplete="new-password" required />
          <div className="form-text">8 caractères minimum.</div>
          {err.motDePasse && <div className="invalid-feedback d-block">{err.motDePasse}</div>}
        </div>
        <div className="col-sm-6">
          <label htmlFor="confirmation" className="form-label">Confirmation</label>
          <input id="confirmation" name="confirmation" type="password" minLength={8} className={champ("confirmation")} autoComplete="new-password" required />
          {err.confirmation && <div className="invalid-feedback d-block">{err.confirmation}</div>}
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="form-label fs-6">Je viens pour</legend>
        <div className="row g-3">
          <div className="col-sm-6">
            <input
              type="radio" className="btn-check" name="profil" id="profil-client"
              value="client" checked={!vendeur} onChange={() => setProfil("client")}
            />
            <label className="btn btn-outline-primary w-100 text-start p-3" htmlFor="profil-client">
              <span className="d-block fw-semibold">Découvrir et acheter</span>
              <small className="d-block opacity-75">Compte client</small>
            </label>
          </div>
          <div className="col-sm-6">
            <input
              type="radio" className="btn-check" name="profil" id="profil-vendeur"
              value="vendeur" checked={vendeur} onChange={() => setProfil("vendeur")}
            />
            <label className="btn btn-outline-primary w-100 text-start p-3" htmlFor="profil-vendeur">
              <span className="d-block fw-semibold">Vendre mes produits</span>
              <small className="d-block opacity-75">Compte vendeur, artisanat et créateurs</small>
            </label>
          </div>
        </div>
      </fieldset>

      {vendeur && (
        <div className="row g-3 mt-1">
          <div className="col-sm-6">
            <label htmlFor="boutique" className="form-label">Nom de votre boutique</label>
            <input id="boutique" name="boutique" className={champ("boutique")} autoComplete="organization" required={vendeur} />
            {err.boutique && <div className="invalid-feedback d-block">{err.boutique}</div>}
          </div>
          <div className="col-sm-6">
            <label htmlFor="siret" className="form-label">SIRET (France)</label>
            <input id="siret" name="siret" inputMode="numeric" pattern="[0-9 ]{14,17}" placeholder="14 chiffres" className={champ("siret")} required={vendeur} />
            {err.siret && <div className="invalid-feedback d-block">{err.siret}</div>}
          </div>
        </div>
      )}

      <div className="form-check my-4">
        <input className="form-check-input" type="checkbox" id="cgu" required />
        <label className="form-check-label" htmlFor="cgu">
          J&apos;accepte les conditions d&apos;utilisation et la politique de confidentialité.
        </label>
      </div>

      <button type="submit" className="btn btn-primary w-100 btn-lg" disabled={enCours}>
        {enCours ? "Création du compte…" : "Créer mon compte"}
      </button>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { connecter, type EtatFormulaire } from "@/lib/actions";

const etatInitial: EtatFormulaire = {};

export default function ConnexionForm({ callbackUrl }: { callbackUrl?: string }) {
  const [etat, action, enCours] = useActionState(connecter, etatInitial);

  return (
    <form action={action} noValidate>
      {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}
      {etat.erreur && (
        <div className="alert alert-danger" role="alert">
          {etat.erreur}
        </div>
      )}
      <div className="mb-3">
        <label htmlFor="email" className="form-label">Adresse e-mail</label>
        <input id="email" name="email" type="email" className="form-control" autoComplete="email" required />
      </div>
      <div className="mb-3">
        <label htmlFor="motDePasse" className="form-label">Mot de passe</label>
        <input id="motDePasse" name="motDePasse" type="password" className="form-control" autoComplete="current-password" required />
      </div>
      <button type="submit" className="btn btn-primary w-100 btn-lg" disabled={enCours}>
        {enCours ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}

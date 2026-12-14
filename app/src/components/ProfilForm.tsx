"use client";

/**
 * Formulaires de l'onglet Profil : modification (prénom, nom, bio,
 * photo de profil et couverture avec compression navigateur comme les
 * produits) et sécurité (changement de mot de passe).
 */

import { useActionState, useState } from "react";
import {
  changerMotDePasse,
  modifierProfil,
  type EtatProfil,
} from "@/lib/actions-profil";
import { compresserImage } from "@/lib/images";

const ETAT_INITIAL: EtatProfil = {};

function ChampPhoto({
  nom,
  libelle,
  valeur,
  onChange,
  rond,
}: {
  nom: string;
  libelle: string;
  valeur: string;
  onChange: (v: string) => void;
  rond?: boolean;
}) {
  const [erreur, setErreur] = useState("");
  return (
    <div className="mb-3">
      <label className="form-label fw-semibold" htmlFor={`photo-${nom}`}>
        {libelle}
      </label>
      <div className="d-flex align-items-center gap-3 flex-wrap">
        {valeur ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={valeur}
            alt=""
            className={rond ? "rounded-circle border" : "rounded-3 border"}
            style={
              rond
                ? { width: 72, height: 72, objectFit: "cover" }
                : { width: 160, height: 72, objectFit: "cover" }
            }
          />
        ) : (
          <span className="text-body-secondary small">Aucune photo pour l'instant.</span>
        )}
        <div className="d-flex gap-2">
          <label className="btn btn-outline-primary btn-sm mb-0" htmlFor={`photo-${nom}`}>
            {valeur ? "Changer la photo" : "Ajouter une photo"}
          </label>
          {valeur && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => onChange("")}
            >
              Retirer
            </button>
          )}
        </div>
      </div>
      <input
        id={`photo-${nom}`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="d-none"
        onChange={async (e) => {
          const fichier = e.target.files?.[0];
          e.target.value = "";
          if (!fichier) return;
          try {
            setErreur("");
            onChange(await compresserImage(fichier));
          } catch (err) {
            setErreur(err instanceof Error ? err.message : "Image illisible.");
          }
        }}
      />
      <input type="hidden" name={nom} value={valeur} />
      {erreur && <div className="text-danger small mt-1">{erreur}</div>}
      <div className="form-text">JPEG, PNG ou WebP, compressée automatiquement. Le SVG n'est pas accepté.</div>
    </div>
  );
}

export function FormulaireProfil({
  prenom,
  nom,
  bio,
  avatar,
  couverture,
  email,
}: {
  prenom: string;
  nom: string;
  bio: string;
  avatar: string;
  couverture: string;
  email: string;
}) {
  const [etat, action, enCours] = useActionState(modifierProfil, ETAT_INITIAL);
  const [photoProfil, setPhotoProfil] = useState(avatar);
  const [photoCouverture, setPhotoCouverture] = useState(couverture);
  const champ = (n: string) => etat.erreursChamps?.[n];

  return (
    <form action={action} noValidate>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      {etat.succes && <div className="alert alert-success">{etat.succes}</div>}
      <ChampPhoto nom="couverture" libelle="Photo de couverture" valeur={photoCouverture} onChange={setPhotoCouverture} />
      <ChampPhoto nom="avatar" libelle="Photo de profil" valeur={photoProfil} onChange={setPhotoProfil} rond />
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label fw-semibold" htmlFor="profil-prenom">Prénom</label>
          <input id="profil-prenom" name="prenom" className={`form-control${champ("prenom") ? " is-invalid" : ""}`} defaultValue={prenom} required />
          {champ("prenom") && <div className="invalid-feedback">{champ("prenom")}</div>}
        </div>
        <div className="col-md-6">
          <label className="form-label fw-semibold" htmlFor="profil-nom">Nom</label>
          <input id="profil-nom" name="nom" className={`form-control${champ("nom") ? " is-invalid" : ""}`} defaultValue={nom} required />
          {champ("nom") && <div className="invalid-feedback">{champ("nom")}</div>}
        </div>
      </div>
      <div className="mt-3">
        <label className="form-label fw-semibold" htmlFor="profil-bio">Bio courte</label>
        <textarea
          id="profil-bio"
          name="bio"
          rows={3}
          maxLength={280}
          className={`form-control${champ("bio") ? " is-invalid" : ""}`}
          defaultValue={bio}
          placeholder="Présentez-vous en quelques mots : votre atelier, vos créations, votre univers…"
        />
        {champ("bio") && <div className="invalid-feedback">{champ("bio")}</div>}
        <div className="form-text">280 caractères maximum, affichée sur votre profil.</div>
      </div>
      <div className="mt-3">
        <label className="form-label fw-semibold" htmlFor="profil-email">Adresse e-mail</label>
        <input id="profil-email" className="form-control" value={email} readOnly disabled />
        <div className="form-text">
          L'adresse e-mail sert d'identifiant de connexion et ne peut pas encore
          être modifiée sur Envolia. Contactez le support si vous devez en changer.
        </div>
      </div>
      <button type="submit" className="btn btn-primary mt-4" disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer le profil"}
      </button>
    </form>
  );
}

export function FormulaireMotDePasse() {
  const [etat, action, enCours] = useActionState(changerMotDePasse, ETAT_INITIAL);
  const champ = (n: string) => etat.erreursChamps?.[n];
  return (
    <form action={action} noValidate>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      {etat.succes && <div className="alert alert-success">{etat.succes}</div>}
      <div className="mb-3">
        <label className="form-label fw-semibold" htmlFor="mdp-actuel">Mot de passe actuel</label>
        <input id="mdp-actuel" name="actuel" type="password" autoComplete="current-password" className={`form-control${champ("actuel") ? " is-invalid" : ""}`} required />
        {champ("actuel") && <div className="invalid-feedback">{champ("actuel")}</div>}
      </div>
      <div className="mb-3">
        <label className="form-label fw-semibold" htmlFor="mdp-nouveau">Nouveau mot de passe</label>
        <input id="mdp-nouveau" name="nouveau" type="password" autoComplete="new-password" className={`form-control${champ("nouveau") ? " is-invalid" : ""}`} required />
        {champ("nouveau") && <div className="invalid-feedback">{champ("nouveau")}</div>}
        <div className="form-text">8 caractères minimum.</div>
      </div>
      <div className="mb-3">
        <label className="form-label fw-semibold" htmlFor="mdp-confirmation">Confirmer le nouveau mot de passe</label>
        <input id="mdp-confirmation" name="confirmation" type="password" autoComplete="new-password" className={`form-control${champ("confirmation") ? " is-invalid" : ""}`} required />
        {champ("confirmation") && <div className="invalid-feedback">{champ("confirmation")}</div>}
      </div>
      <button type="submit" className="btn btn-primary" disabled={enCours}>
        {enCours ? "Modification…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}

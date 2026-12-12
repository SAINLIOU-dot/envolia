"use client";

import { useActionState, useState } from "react";
import type { EtatFormulaire } from "@/lib/actions";
import { enregistrerTheme } from "@/lib/actions-produits";
import { THEMES } from "@/lib/catalogue";

export default function ThemeForm({
  themeActuel,
  couleurActuelle,
  descriptionActuelle,
  slug,
}: {
  themeActuel: string;
  couleurActuelle: string;
  descriptionActuelle: string;
  slug: string;
}) {
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    async (e, fd) => {
      const r = await enregistrerTheme(e, fd);
      if (!r.erreur) setEnregistre(true);
      return r;
    },
    {},
  );
  const [enregistre, setEnregistre] = useState(false);

  return (
    <form action={formAction} noValidate onChange={() => setEnregistre(false)}>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      {enregistre && !etat.erreur && (
        <div className="alert alert-success">
          Apparence enregistrée.{" "}
          <a href={`/boutique/${slug}`} className="alert-link">
            Voir ma vitrine publique
          </a>
        </div>
      )}
      <fieldset className="mb-4">
        <legend className="form-label fs-6">Thème de la vitrine</legend>
        <div className="row g-3">
          {THEMES.map((t) => (
            <div className="col-sm-4" key={t.id}>
              <input
                type="radio"
                className="btn-check"
                name="nom"
                id={`theme-${t.id}`}
                value={t.id}
                defaultChecked={themeActuel === t.id}
                autoComplete="off"
              />
              <label className="btn btn-outline-primary w-100 text-start p-3" htmlFor={`theme-${t.id}`}>
                <span className="d-block fw-semibold">{t.nom}</span>
                <small className="d-block opacity-75">{t.description}</small>
              </label>
            </div>
          ))}
        </div>
      </fieldset>
      <div className="mb-3">
        <label htmlFor="couleur" className="form-label">Couleur principale</label>
        <input
          id="couleur"
          name="couleur"
          type="color"
          className="form-control form-control-color"
          defaultValue={couleurActuelle}
          title="Choisir une couleur"
        />
      </div>
      <div className="mb-4">
        <label htmlFor="description" className="form-label">
          Description de la boutique (affichée sur la vitrine)
        </label>
        <textarea
          id="description"
          name="description"
          className="form-control"
          rows={3}
          defaultValue={descriptionActuelle}
          placeholder="Atelier de savons artisanaux, fabriqués à la main en France…"
        />
      </div>
      <button type="submit" className="btn btn-primary btn-lg" disabled={enCours}>
        {enCours ? "Enregistrement…" : "Enregistrer l'apparence"}
      </button>
    </form>
  );
}

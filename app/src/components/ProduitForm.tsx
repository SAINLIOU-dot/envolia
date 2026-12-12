"use client";

import { useActionState } from "react";
import type { EtatFormulaire } from "@/lib/actions";

type ProduitInitial = {
  nom: string;
  description: string | null;
  prixCents: number;
  stock: number;
  categorie: string | null;
  photos: string[];
  publie: boolean;
};

export default function ProduitForm({
  action,
  produit,
  libelleBouton,
}: {
  action: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>;
  produit?: ProduitInitial;
  libelleBouton: string;
}) {
  const [etat, formAction, enCours] = useActionState<EtatFormulaire, FormData>(
    action,
    {},
  );
  const err = etat.erreursChamps ?? {};
  const champ = (nom: string) =>
    err[nom] ? <div className="invalid-feedback d-block">{err[nom]}</div> : null;

  return (
    <form action={formAction} noValidate>
      {etat.erreur && <div className="alert alert-danger">{etat.erreur}</div>}
      <div className="mb-3">
        <label htmlFor="nom" className="form-label">Nom du produit *</label>
        <input id="nom" name="nom" className="form-control" required
          defaultValue={produit?.nom ?? ""} placeholder="Savon artisanal à la lavande" />
        {champ("nom")}
      </div>
      <div className="mb-3">
        <label htmlFor="description" className="form-label">Description</label>
        <textarea id="description" name="description" className="form-control" rows={3}
          defaultValue={produit?.description ?? ""} />
        {champ("description")}
      </div>
      <div className="row g-3">
        <div className="col-sm-4">
          <label htmlFor="prix" className="form-label">Prix (€) *</label>
          <input id="prix" name="prix" className="form-control" required inputMode="decimal"
            defaultValue={produit ? (produit.prixCents / 100).toFixed(2).replace(".", ",") : ""}
            placeholder="8,50" />
          {champ("prix")}
        </div>
        <div className="col-sm-4">
          <label htmlFor="stock" className="form-label">Stock *</label>
          <input id="stock" name="stock" type="number" min="0" className="form-control" required
            defaultValue={produit?.stock ?? 0} />
          {champ("stock")}
        </div>
        <div className="col-sm-4">
          <label htmlFor="categorie" className="form-label">Catégorie</label>
          <input id="categorie" name="categorie" className="form-control"
            defaultValue={produit?.categorie ?? ""} placeholder="Savons, Bougies…" />
          {champ("categorie")}
        </div>
      </div>
      <div className="mb-3 mt-3">
        <label htmlFor="photoUrl" className="form-label">Photo (URL de l'image)</label>
        <input id="photoUrl" name="photoUrl" type="url" className="form-control"
          defaultValue={produit?.photos[0] ?? ""} placeholder="https://…" />
        <div className="form-text">
          En attendant l'upload vers le stockage S3 (variables documentées dans le README),
          collez l'URL d'une image hébergée.
        </div>
        {champ("photoUrl")}
      </div>
      <div className="form-check form-switch mb-4">
        <input id="publie" name="publie" type="checkbox" className="form-check-input"
          defaultChecked={produit?.publie ?? false} />
        <label htmlFor="publie" className="form-check-label">
          Publié sur ma vitrine (décoché = brouillon, invisible du public)
        </label>
      </div>
      <button type="submit" className="btn btn-primary btn-lg" disabled={enCours}>
        {enCours ? "Enregistrement…" : libelleBouton}
      </button>
    </form>
  );
}

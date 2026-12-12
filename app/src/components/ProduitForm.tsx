"use client";

import { useActionState, useRef, useState } from "react";
import { compresserImage } from "@/lib/images";
import { IconeImage } from "./Icones";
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
  const [photo, setPhoto] = useState(produit?.photos[0] ?? "");
  const [erreurPhoto, setErreurPhoto] = useState("");
  const [compression, setCompression] = useState(false);
  const champFichier = useRef<HTMLInputElement>(null);

  async function choisirPhoto(fichier: File | undefined) {
    if (!fichier) return;
    setErreurPhoto("");
    setCompression(true);
    try {
      // Redimensionnée et compressée dans le navigateur, puis envoyée
      // dans le champ photo (data URL) : aucun stockage externe requis.
      setPhoto(await compresserImage(fichier));
    } catch (e) {
      setErreurPhoto(e instanceof Error ? e.message : "Image illisible.");
    } finally {
      setCompression(false);
      if (champFichier.current) champFichier.current.value = "";
    }
  }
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
        <label className="form-label" htmlFor="photoFichier">Photo du produit</label>
        <div className="d-flex flex-wrap gap-3 align-items-start">
          {photo ? (
            // Aperçu de la photo choisie (fichier téléversé ou URL).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo}
              alt="Aperçu de la photo du produit"
              className="rounded-3 shadow-sm"
              style={{ width: "9rem", aspectRatio: "4 / 3", objectFit: "cover" }}
            />
          ) : (
            <div
              className="rounded-3 placeholder-produit d-flex flex-column align-items-center justify-content-center gap-1"
              style={{ width: "9rem", aspectRatio: "4 / 3" }}
              aria-hidden="true"
            >
              <IconeImage taille={34} />
              <small className="fw-medium">Aucune photo</small>
            </div>
          )}
          <div className="flex-grow-1" style={{ minWidth: "16rem" }}>
            <input
              id="photoFichier"
              ref={champFichier}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="form-control"
              disabled={compression}
              onChange={(e) => choisirPhoto(e.target.files?.[0])}
            />
            <div className="form-text">
              {compression
                ? "Compression de l'image en cours…"
                : "Choisissez une photo depuis votre appareil : elle est redimensionnée et compressée automatiquement. Une belle photo vend beaucoup mieux."}
            </div>
            {photo && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm mt-2"
                onClick={() => setPhoto("")}
              >
                Retirer la photo
              </button>
            )}
          </div>
        </div>
        {erreurPhoto && <div className="invalid-feedback d-block">{erreurPhoto}</div>}
        <label htmlFor="photoUrl" className="form-label mt-3">
          …ou adresse d&apos;une image hébergée (https://…)
        </label>
        <input
          id="photoUrl"
          name={photo.startsWith("data:") ? undefined : "photoUrl"}
          type="text"
          className="form-control"
          value={photo.startsWith("data:") ? "" : photo}
          placeholder="https://…"
          onChange={(e) => setPhoto(e.target.value)}
        />
        {photo.startsWith("data:") && (
          <input type="hidden" name="photoUrl" value={photo} />
        )}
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

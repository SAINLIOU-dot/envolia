"use client";

import { useActionState, useRef, useState } from "react";
import { compresserImage } from "@/lib/images";
import { IconeImage } from "./Icones";
import type { EtatFormulaire } from "@/lib/actions";

type VarianteInitiale = {
  id: string;
  nom: string;
  prixDiffCents: number;
  stock: number;
};

type ProduitInitial = {
  nom: string;
  description: string | null;
  prixCents: number;
  stock: number;
  categorie: string | null;
  photos: string[];
  publie: boolean;
  typeVariante?: string | null;
  personnalisable?: boolean;
  libellePersonnalisation?: string | null;
  variants?: VarianteInitiale[];
};

type LigneVariante = { id?: string; nom: string; prixDiff: string; stock: string };

function eurosSigne(cents: number): string {
  if (cents === 0) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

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
  const [variantes, setVariantes] = useState<LigneVariante[]>(
    (produit?.variants ?? []).map((v) => ({
      id: v.id,
      nom: v.nom,
      prixDiff: eurosSigne(v.prixDiffCents),
      stock: String(v.stock),
    })),
  );
  const [personnalisable, setPersonnalisable] = useState(
    produit?.personnalisable ?? false,
  );

  function majVariante(index: number, champ: keyof LigneVariante, valeur: string) {
    setVariantes((lignes) =>
      lignes.map((l, i) => (i === index ? { ...l, [champ]: valeur } : l)),
    );
  }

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
          {variantes.length > 0 && (
            <div className="form-text">
              Avec des variantes, le stock total est la somme des stocks par
              variante ci-dessous.
            </div>
          )}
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
      <fieldset className="border rounded-3 p-3 mb-3">
        <legend className="float-none w-auto px-2 h6 fw-bold mb-0">
          Variantes (taille, couleur…)
        </legend>
        <p className="small text-body-secondary">
          Optionnel. Si vous ajoutez des variantes, le client devra en choisir
          une, le stock sera suivi par variante, et le prix pourra varier
          (différentiel en euros, ex. 2,00 ou -1,50 ; vide = même prix).
        </p>
        {variantes.length > 0 && (
          <div className="mb-3" style={{ maxWidth: "20rem" }}>
            <label htmlFor="typeVariante" className="form-label">
              Ce que le client choisit *
            </label>
            <input
              id="typeVariante"
              name="typeVariante"
              className="form-control"
              required
              maxLength={40}
              defaultValue={produit?.typeVariante ?? ""}
              placeholder="Taille, Couleur, Parfum…"
            />
            {champ("typeVariante")}
          </div>
        )}
        {variantes.map((v, i) => (
          <div className="row g-2 align-items-end mb-2" key={v.id ?? `nouvelle-${i}`}>
            <div className="col-sm-5">
              <label className="form-label" htmlFor={`variante-nom-${i}`}>Valeur</label>
              <input
                id={`variante-nom-${i}`}
                className="form-control"
                required
                maxLength={60}
                value={v.nom}
                placeholder="S, Rouge, Lavande…"
                onChange={(e) => majVariante(i, "nom", e.target.value)}
              />
            </div>
            <div className="col-sm-3">
              <label className="form-label" htmlFor={`variante-diff-${i}`}>
                Différentiel (€)
              </label>
              <input
                id={`variante-diff-${i}`}
                className="form-control"
                inputMode="decimal"
                value={v.prixDiff}
                placeholder="0,00"
                onChange={(e) => majVariante(i, "prixDiff", e.target.value)}
              />
            </div>
            <div className="col-sm-2">
              <label className="form-label" htmlFor={`variante-stock-${i}`}>Stock</label>
              <input
                id={`variante-stock-${i}`}
                type="number"
                min="0"
                className="form-control"
                required
                value={v.stock}
                onChange={(e) => majVariante(i, "stock", e.target.value)}
              />
            </div>
            <div className="col-sm-2 d-grid">
              <button
                type="button"
                className="btn btn-outline-danger"
                onClick={() =>
                  setVariantes((lignes) => lignes.filter((_, j) => j !== i))
                }
              >
                Retirer
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={() =>
            setVariantes((lignes) => [...lignes, { nom: "", prixDiff: "", stock: "0" }])
          }
        >
          Ajouter une variante
        </button>
        {champ("variantes")}
        <input
          type="hidden"
          name="variantes"
          value={JSON.stringify(
            variantes.map((v) => ({
              ...(v.id ? { id: v.id } : {}),
              nom: v.nom,
              prixDiff: v.prixDiff,
              stock: Number(v.stock) || 0,
            })),
          )}
        />
      </fieldset>
      <fieldset className="border rounded-3 p-3 mb-3">
        <legend className="float-none w-auto px-2 h6 fw-bold mb-0">
          Personnalisation à la commande
        </legend>
        <div className="form-check form-switch mb-2">
          <input
            id="personnalisable"
            name="personnalisable"
            type="checkbox"
            className="form-check-input"
            checked={personnalisable}
            onChange={(e) => setPersonnalisable(e.target.checked)}
          />
          <label htmlFor="personnalisable" className="form-check-label">
            Le client saisit un texte à la commande (gravure, prénom…)
          </label>
        </div>
        {personnalisable && (
          <div style={{ maxWidth: "24rem" }}>
            <label htmlFor="libellePersonnalisation" className="form-label">
              Ce que le client doit saisir *
            </label>
            <input
              id="libellePersonnalisation"
              name="libellePersonnalisation"
              className="form-control"
              required
              maxLength={80}
              defaultValue={produit?.libellePersonnalisation ?? ""}
              placeholder="Prénom à graver"
            />
            {champ("libellePersonnalisation")}
          </div>
        )}
      </fieldset>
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

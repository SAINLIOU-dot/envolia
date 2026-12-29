"use client";

import Link from "next/link";
import { useState } from "react";
import { ajouterAuPanier } from "@/lib/actions-panier";
// Formatage local : catalogue.ts importe Prisma (serveur uniquement).
function formatPrix(prixCents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(prixCents / 100);
}

export type VarianteChoix = {
  id: string;
  nom: string;
  prixDiffCents: number;
  stock: number;
};

/**
 * Ajout au panier réel : formulaire serveur, panier par boutique en cookie
 * httpOnly, prix relus en base côté serveur. Si le produit a des variantes,
 * le choix est obligatoire et le prix affiché suit le différentiel ; si le
 * produit est personnalisable, le texte du client est requis (100 car.).
 * En mode compact (cartes), un produit à variantes/personnalisation renvoie
 * vers la fiche pour faire le choix.
 */
export default function AjouterPanier({
  produitId,
  stock,
  compact = false,
  lienFiche,
  prixCents,
  typeVariante,
  variantes = [],
  personnalisable = false,
  libellePersonnalisation,
}: {
  produitId: string;
  stock: number;
  compact?: boolean;
  lienFiche?: string;
  prixCents?: number;
  typeVariante?: string | null;
  variantes?: VarianteChoix[];
  personnalisable?: boolean;
  libellePersonnalisation?: string | null;
}) {
  const [varianteId, setVarianteId] = useState("");
  const variante = variantes.find((v) => v.id === varianteId) ?? null;
  const stockDispo = variante ? variante.stock : stock;
  const prixAffiche =
    prixCents !== undefined ? prixCents + (variante?.prixDiffCents ?? 0) : null;

  if (compact && (variantes.length > 0 || personnalisable) && lienFiche) {
    return (
      <Link href={lienFiche} className={`btn btn-sm btn-primary${compact ? " w-100" : ""}`}>
        Choisir
      </Link>
    );
  }
  if (stock === 0 && variantes.every((v) => v.stock === 0)) {
    return (
      <button className={`btn btn-secondary${compact ? " btn-sm w-100" : " btn-lg"}`} disabled>
        Épuisé
      </button>
    );
  }
  if (compact) {
    return (
      <form action={ajouterAuPanier.bind(null, produitId)}>
        <input type="hidden" name="quantite" value="1" />
        <button className="btn btn-sm btn-primary w-100" type="submit">
          Ajouter
        </button>
      </form>
    );
  }
  return (
    <form
      action={ajouterAuPanier.bind(null, produitId)}
      style={{ maxWidth: "28rem" }}
    >
      {variantes.length > 0 && (
        <div className="mb-3">
          <label htmlFor="varianteId" className="form-label">
            {typeVariante ?? "Variante"} *
          </label>
          <select
            id="varianteId"
            name="varianteId"
            className="form-select"
            required
            value={varianteId}
            onChange={(e) => setVarianteId(e.target.value)}
          >
            <option value="" disabled>
              Choisissez…
            </option>
            {variantes.map((v) => (
              <option key={v.id} value={v.id} disabled={v.stock === 0}>
                {v.nom}
                {v.prixDiffCents !== 0 && prixCents !== undefined
                  ? ` — ${formatPrix(prixCents + v.prixDiffCents)}`
                  : ""}
                {v.stock === 0 ? " (épuisé)" : ""}
              </option>
            ))}
          </select>
          {variante && (
            <div className="form-text">
              {variante.stock === 0
                ? "Cette option est épuisée."
                : variante.stock <= 10
                  ? `Plus que ${variante.stock} en stock pour cette option.`
                  : "En stock."}
            </div>
          )}
        </div>
      )}
      {personnalisable && (
        <div className="mb-3">
          <label htmlFor="personnalisation" className="form-label">
            {libellePersonnalisation ?? "Personnalisation"} *
          </label>
          <input
            id="personnalisation"
            name="personnalisation"
            className="form-control"
            required
            maxLength={100}
            placeholder="Écrivez exactement le texte souhaité"
          />
          <div className="form-text">
            Vérifiez l&apos;orthographe : ce texte sera transmis tel quel à la
            boutique (100 caractères maximum).
          </div>
        </div>
      )}
      {prixAffiche !== null && variantes.length > 0 && (
        <p className="fs-4 fw-bold mb-2">{formatPrix(prixAffiche)}</p>
      )}
      <div className="row g-2 align-items-end">
        <div className="col-4">
          <label htmlFor="quantite" className="form-label">Quantité</label>
          <input
            id="quantite"
            name="quantite"
            type="number"
            min="1"
            max={Math.max(1, stockDispo)}
            defaultValue="1"
            className="form-control"
          />
        </div>
        <div className="col-8 d-grid">
          <button
            className="btn btn-primary btn-lg"
            type="submit"
            disabled={variantes.length > 0 && (!variante || variante.stock === 0)}
          >
            Ajouter au panier
          </button>
        </div>
      </div>
    </form>
  );
}

import Link from "next/link";
import { formatPrix } from "@/lib/catalogue";
import AjouterPanier from "./AjouterPanier";
import BoutonFavori from "./BoutonFavori";

type ProduitCarte = {
  id: string;
  nom: string;
  prixCents: number;
  stock: number;
  photos: string[];
  shop: { nom: string; slug: string };
};

/** Carte produit façon « carte de recette » : un clic ouvre la fiche. */
export default function CarteProduit({
  produit,
  couleur,
  classeCarte = "card h-100 shadow-sm",
  estFavori = false,
  connecte = false,
  quantiteVendue,
}: {
  produit: ProduitCarte;
  couleur?: string;
  classeCarte?: string;
  estFavori?: boolean;
  connecte?: boolean;
  quantiteVendue?: number;
}) {
  return (
    <div className={classeCarte}>
      <Link
        href={`/boutique/${produit.shop.slug}/produit/${produit.id}`}
        className="text-decoration-none"
      >
      {produit.photos[0] ? (
        // URL fournie par le vendeur (upload S3 plus tard) : <img> simple.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={produit.photos[0]}
          alt={produit.nom}
          className="card-img-top"
          style={{ aspectRatio: "4 / 3", objectFit: "cover" }}
        />
      ) : (
        <div
          className="ratio ratio-4x3 bg-body-secondary rounded-top"
          role="img"
          aria-label="Image du produit"
        />
      )}
      <div className="card-body">
        <h3 className="h6 card-title text-body">{produit.nom}</h3>
        <p className="card-text small text-body-secondary mb-2">{produit.shop.nom}</p>
        <span className="fw-bold" style={{ color: couleur ?? "var(--bs-primary)" }}>
          {formatPrix(produit.prixCents)}
        </span>
        {produit.stock === 0 && (
          <span className="badge text-bg-secondary ms-2">Épuisé</span>
        )}
        {produit.stock > 0 && produit.stock <= 10 && (
          <span className="badge text-bg-warning ms-2">Stock faible</span>
        )}
      </div>
      </Link>
      <div className="card-footer bg-body border-top-0 pt-0 d-flex gap-2 align-items-center">
        <AjouterPanier produitId={produit.id} stock={produit.stock} compact />
        <span className="ms-auto">
          <BoutonFavori produitId={produit.id} estFavori={estFavori} connecte={connecte} />
        </span>
      </div>
    </div>
  );
}

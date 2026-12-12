import Link from "next/link";
import { formatPrix } from "@/lib/catalogue";
import AjouterPanier from "./AjouterPanier";
import BoutonFavori from "./BoutonFavori";
import BadgeSiret from "./BadgeSiret";
import { IconeImage } from "./Icones";
import { Etoiles } from "./Avis";

type ProduitCarte = {
  id: string;
  nom: string;
  prixCents: number;
  stock: number;
  photos: string[];
  personnalisable?: boolean;
  variants?: { id: string }[];
  shop: { nom: string; slug: string; siret?: string | null; siretVerifie?: boolean | null };
};

/** Carte produit façon « carte de recette » : un clic ouvre la fiche. */
export default function CarteProduit({
  produit,
  couleur,
  classeCarte = "card h-100 shadow-sm",
  estFavori = false,
  connecte = false,
  quantiteVendue,
  note,
}: {
  produit: ProduitCarte;
  couleur?: string;
  classeCarte?: string;
  estFavori?: boolean;
  connecte?: boolean;
  quantiteVendue?: number;
  /** Note moyenne réelle du produit, si des avis existent. */
  note?: { moyenne: number | null; nombre: number };
}) {
  return (
    <div className={`${classeCarte} carte-produit`}>
      <Link
        href={`/boutique/${produit.shop.slug}/produit/${produit.id}`}
        className="text-decoration-none"
      >
      <div className="position-relative overflow-hidden">
        {produit.photos[0] ? (
          // Photo du vendeur (URL ou image téléversée compressée) : <img> simple.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={produit.photos[0]}
            alt={produit.nom}
            className="card-img-top carte-produit-img"
            style={{ aspectRatio: "4 / 3", objectFit: "cover" }}
            loading="lazy"
          />
        ) : (
          <div
            className="ratio ratio-4x3 placeholder-produit"
            role="img"
            aria-label={`Photo de ${produit.nom} à venir`}
          >
            <span className="d-flex flex-column align-items-center justify-content-center gap-1">
              <IconeImage taille={40} />
              <small className="fw-medium">Photo à venir</small>
            </span>
          </div>
        )}
        {quantiteVendue !== undefined && quantiteVendue > 0 && (
          <span className="badge text-bg-primary position-absolute top-0 start-0 m-2 shadow-sm">
            {quantiteVendue} vendu{quantiteVendue > 1 ? "s" : ""}
          </span>
        )}
        {produit.stock === 0 && (
          <span className="badge text-bg-dark position-absolute top-0 end-0 m-2">Épuisé</span>
        )}
      </div>
      <div className="card-body">
        <h3 className="h6 card-title text-body mb-1">{produit.nom}</h3>
        <p className="card-text small text-body-secondary mb-1 d-flex flex-wrap align-items-center gap-2">
          <span>{produit.shop.nom}</span>
          <BadgeSiret shop={produit.shop} compact />
        </p>
        {note && note.moyenne !== null && note.nombre > 0 && (
          <p className="small mb-1">
            <Etoiles note={note.moyenne} />{" "}
            <span className="text-body-secondary">
              {note.moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ({note.nombre} avis)
            </span>
          </p>
        )}
        <span className="fs-5 fw-bold" style={{ color: couleur ?? "var(--bs-primary)" }}>
          {formatPrix(produit.prixCents)}
        </span>
        {produit.stock > 0 && produit.stock <= 10 && (
          <span className="badge text-bg-warning ms-2">Plus que {produit.stock} en stock</span>
        )}
      </div>
      </Link>
      <div className="card-footer bg-body border-top-0 pt-0 d-flex gap-2 align-items-center">
        <AjouterPanier
          produitId={produit.id}
          stock={produit.stock}
          compact
          lienFiche={`/boutique/${produit.shop.slug}/produit/${produit.id}`}
          variantes={(produit.variants ?? []).map((v) => ({
            id: v.id,
            nom: "",
            prixDiffCents: 0,
            stock: 0,
          }))}
          personnalisable={produit.personnalisable ?? false}
        />
        <span className="ms-auto">
          <BoutonFavori produitId={produit.id} estFavori={estFavori} connecte={connecte} />
        </span>
      </div>
    </div>
  );
}

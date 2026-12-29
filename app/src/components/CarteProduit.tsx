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

/**
 * Carte du flux marketplace, inspirée Facebook Marketplace / Instagram
 * Shop : photo carrée dominante, prix en premier, titre court, boutique
 * en petit, cœur favori sur la photo. Un clic ouvre la fiche produit.
 */
export default function CarteProduit({
  produit,
  couleur,
  classeCarte = "card h-100 border-0 shadow-sm",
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
  note?: { moyenne: number | null; nombre: number };
}) {
  const fiche = `/boutique/${produit.shop.slug}/produit/${produit.id}`;
  return (
    <div className={`${classeCarte} carte-produit rounded-4`}>
      <div className="position-relative overflow-hidden">
        <Link href={fiche} className="text-decoration-none" aria-label={produit.nom}>
          {produit.photos[0] ? (
            // Photo du vendeur (URL ou image téléversée compressée) : <img> simple.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={produit.photos[0]}
              alt={produit.nom}
              className="card-img-top carte-produit-img"
              style={{ aspectRatio: "1 / 1", objectFit: "cover" }}
              loading="lazy"
            />
          ) : (
            <div
              className="ratio ratio-1x1 placeholder-produit"
              role="img"
              aria-label={`Photo de ${produit.nom} à venir`}
            >
              <span className="d-flex flex-column align-items-center justify-content-center gap-1">
                <IconeImage taille={36} />
                <small className="fw-medium">Photo à venir</small>
              </span>
            </div>
          )}
        </Link>
        {quantiteVendue !== undefined && quantiteVendue > 0 && (
          <span className="badge text-bg-primary position-absolute top-0 start-0 m-2 shadow-sm">
            {quantiteVendue} vendu{quantiteVendue > 1 ? "s" : ""}
          </span>
        )}
        {produit.stock === 0 && (
          <span className="badge text-bg-dark position-absolute bottom-0 start-0 m-2">Épuisé</span>
        )}
        <span className="position-absolute top-0 end-0 m-2 carte-favori">
          <BoutonFavori produitId={produit.id} estFavori={estFavori} connecte={connecte} />
        </span>
      </div>
      <Link href={fiche} className="text-decoration-none text-body">
        <div className="card-body py-2 px-3">
          <div className="d-flex align-items-baseline gap-2 flex-wrap">
            <span className="fs-5 fw-bold" style={{ color: couleur ?? "var(--bs-body-color)" }}>
              {formatPrix(produit.prixCents)}
            </span>
            {produit.stock > 0 && produit.stock <= 10 && (
              <small className="text-warning-emphasis fw-medium">{`Plus que ${produit.stock} en stock`}</small>
            )}
          </div>
          <h3 className="h6 card-title mb-0 carte-titre">{produit.nom}</h3>
          {note && note.moyenne !== null && note.nombre > 0 && (
            <p className="small mb-0">
              <Etoiles note={note.moyenne} />{" "}
              <span className="text-body-secondary">
                {note.moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ({note.nombre})
              </span>
            </p>
          )}
        </div>
      </Link>
      <p className="small text-body-secondary mb-0 px-3 d-flex flex-wrap align-items-center gap-1">
        <Link href={`/boutique/${produit.shop.slug}`} className="text-body-secondary text-truncate flex-grow-1" style={{ minWidth: 0 }}>
          {produit.shop.nom}
        </Link>
        <BadgeSiret shop={produit.shop} compact />
      </p>
      <div className="card-footer bg-body border-top-0 pt-0 px-3 pb-3">
        <AjouterPanier
          produitId={produit.id}
          stock={produit.stock}
          compact
          lienFiche={fiche}
          variantes={(produit.variants ?? []).map((v) => ({
            id: v.id,
            nom: "",
            prixDiffCents: 0,
            stock: 0,
          }))}
          personnalisable={produit.personnalisable ?? false}
        />
      </div>
    </div>
  );
}

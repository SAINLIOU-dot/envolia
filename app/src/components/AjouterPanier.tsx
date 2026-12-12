import { ajouterAuPanier } from "@/lib/actions-panier";

/**
 * Ajout au panier réel (Sprint 3) : formulaire serveur, panier par boutique
 * conservé en cookie httpOnly, prix relus en base côté serveur.
 */
export default function AjouterPanier({
  produitId,
  stock,
  compact = false,
}: {
  produitId: string;
  stock: number;
  compact?: boolean;
}) {
  if (stock === 0) {
    return (
      <button className={`btn btn-secondary${compact ? " btn-sm" : " btn-lg"}`} disabled>
        Épuisé
      </button>
    );
  }
  if (compact) {
    return (
      <form action={ajouterAuPanier.bind(null, produitId)}>
        <input type="hidden" name="quantite" value="1" />
        <button className="btn btn-sm btn-primary" type="submit">
          Ajouter
        </button>
      </form>
    );
  }
  return (
    <form
      action={ajouterAuPanier.bind(null, produitId)}
      className="row g-2 align-items-end"
      style={{ maxWidth: "24rem" }}
    >
      <div className="col-4">
        <label htmlFor="quantite" className="form-label">Quantité</label>
        <input
          id="quantite"
          name="quantite"
          type="number"
          min="1"
          max={stock}
          defaultValue="1"
          className="form-control"
        />
      </div>
      <div className="col-8 d-grid">
        <button className="btn btn-primary btn-lg" type="submit">
          Ajouter au panier
        </button>
      </div>
    </form>
  );
}

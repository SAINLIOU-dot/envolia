import Link from "next/link";
import { basculerPublication, boutiqueDuVendeur, effacerProduit } from "@/lib/actions-produits";
import { formatPrix, listerProduitsVendeur } from "@/lib/catalogue";

export const metadata = { title: "Mes produits — Envolia" };
export const dynamic = "force-dynamic";

export default async function MesProduits() {
  const { shop } = await boutiqueDuVendeur();
  const produits = await listerProduitsVendeur(shop.id);

  return (
    <main className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Mes produits</h1>
          <p className="text-body-secondary mb-0">
            {shop.nom} ·{" "}
            <Link href={`/boutique/${shop.slug}`}>voir ma vitrine publique</Link>
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link href="/dashboard/produits/importer" className="btn btn-outline-primary">
            Importer (CSV / Etsy)
          </Link>
          <Link href="/dashboard/produits/nouveau" className="btn btn-primary">
            Ajouter un produit
          </Link>
        </div>
      </div>

      {produits.some((p) => !p.publie) && (
        <div className="alert alert-warning">
          <strong>{produits.filter((p) => !p.publie).length} produit(s) en brouillon</strong> : ils
          n&apos;apparaissent pas sur votre vitrine publique ni dans la marketplace.
          Cliquez sur <strong>Publier</strong> pour les mettre en vente.
        </div>
      )}
      {produits.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center">
            <p className="text-body-secondary">
              Aucun produit pour l&apos;instant. Enregistrez votre première marchandise.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link href="/dashboard/produits/nouveau" className="btn btn-primary">
                Ajouter un produit
              </Link>
              <Link href="/dashboard/produits/importer" className="btn btn-outline-primary">
                Importer depuis Etsy ou un CSV
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col" style={{ minWidth: 0 }}>Produit</th>
                  <th scope="col" className="d-none d-md-table-cell">Catégorie</th>
                  <th scope="col" className="text-nowrap">Prix</th>
                  <th scope="col" className="d-none d-md-table-cell">Stock</th>
                  <th scope="col" className="d-none d-md-table-cell">État</th>
                  <th scope="col" className="text-end position-sticky end-0 bg-body">Actions</th>
                </tr>
              </thead>
              <tbody>
                {produits.map((p) => (
                  <tr key={p.id}>
                    <td className="fw-semibold text-break" style={{ minWidth: 0, maxWidth: "9rem" }}>{p.nom}</td>
                    <td className="d-none d-md-table-cell">{p.categorie ?? "—"}</td>
                    <td className="text-nowrap">{formatPrix(p.prixCents)}</td>
                    <td className="d-none d-md-table-cell">{p.stock}</td>
                    <td className="d-none d-md-table-cell">
                      {p.publie ? (
                        <span className="badge text-bg-success">Publié</span>
                      ) : (
                        <span className="badge text-bg-secondary">Brouillon</span>
                      )}
                    </td>
                    <td className="text-end position-sticky end-0 bg-body">
                      <div className="d-flex flex-column flex-md-row justify-content-end gap-1">
                      <form action={basculerPublication.bind(null, p.id)}>
                        <button type="submit" className={`btn btn-sm w-100 text-nowrap ${p.publie ? "btn-outline-warning" : "btn-success"}`}>
                          {p.publie ? "Dépublier" : "Publier"}
                        </button>
                      </form>
                      <Link
                        href={`/dashboard/produits/${p.id}`}
                        className="btn btn-sm btn-outline-secondary text-nowrap"
                      >
                        Modifier
                      </Link>
                      <form action={effacerProduit.bind(null, p.id)}>
                        <button type="submit" className="btn btn-sm btn-outline-danger w-100 text-nowrap">
                          Supprimer
                        </button>
                      </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

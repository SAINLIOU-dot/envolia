import Link from "next/link";
import PromoForm from "@/components/PromoForm";
import {
  basculerCodePromo,
  listerCodesPromo,
  supprimerCodePromo,
} from "@/lib/actions-livraison-promo";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { formatPrix } from "@/lib/catalogue";

export const metadata = { title: "Codes promo — Envolia" };
export const dynamic = "force-dynamic";

export default async function CodesPromo({
  searchParams,
}: {
  searchParams: Promise<{ cree?: string }>;
}) {
  const { shop } = await boutiqueDuVendeur();
  const { cree } = await searchParams;
  const codes = await listerCodesPromo(shop.id);
  const maintenant = new Date();

  return (
    <main className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Codes promo</h1>
          <p className="text-body-secondary mb-0">
            {shop.nom} · un seul code par commande, remise sur les produits
            (les frais de port restent dus sauf franco atteint).
          </p>
        </div>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Retour au tableau de bord
        </Link>
      </div>

      {cree && (
        <div className="alert alert-success" role="alert">
          Code promo créé : vos clients peuvent l&apos;utiliser dès maintenant
          dans leur panier.
        </div>
      )}

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 fw-bold mb-3">Créer un code promo</h2>
          <PromoForm />
        </div>
      </div>

      {codes.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center text-body-secondary">
            Aucun code promo pour l&apos;instant. Créez-en un pour vos lancements,
            marchés ou clients fidèles.
          </div>
        </div>
      ) : (
        <div className="card shadow-sm">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col" className="text-nowrap">Remise</th>
                  <th scope="col" className="d-none d-md-table-cell">Utilisations</th>
                  <th scope="col" className="d-none d-md-table-cell">Expiration</th>
                  <th scope="col">État</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {codes.map((c) => {
                  const expire = c.dateExpiration !== null && c.dateExpiration < maintenant;
                  const epuise =
                    c.utilisationMax !== null && c.utilisations >= c.utilisationMax;
                  return (
                    <tr key={c.id}>
                      <td className="fw-semibold">
                        <code>{c.code}</code>
                      </td>
                      <td>
                        {c.type === "pourcentage"
                          ? `-${c.valeur} %`
                          : `-${formatPrix(c.valeur)}`}
                      </td>
                      <td className="d-none d-md-table-cell">
                        {c.utilisations}
                        {c.utilisationMax !== null ? ` / ${c.utilisationMax}` : ""}
                      </td>
                      <td className="d-none d-md-table-cell">
                        {c.dateExpiration
                          ? c.dateExpiration.toLocaleDateString("fr-FR")
                          : "—"}
                      </td>
                      <td>
                        {!c.actif ? (
                          <span className="badge text-bg-secondary">Désactivé</span>
                        ) : expire ? (
                          <span className="badge text-bg-danger">Expiré</span>
                        ) : epuise ? (
                          <span className="badge text-bg-warning">Quota atteint</span>
                        ) : (
                          <span className="badge text-bg-success">Actif</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        <form
                          className="d-inline"
                          action={basculerCodePromo.bind(null, c.id)}
                        >
                          <button
                            type="submit"
                            className={`btn btn-sm me-2 ${c.actif ? "btn-outline-warning" : "btn-success"}`}
                          >
                            {c.actif ? "Désactiver" : "Activer"}
                          </button>
                        </form>
                        <form
                          className="d-inline"
                          action={supprimerCodePromo.bind(null, c.id)}
                        >
                          <button type="submit" className="btn btn-sm btn-outline-danger">
                            Supprimer
                          </button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

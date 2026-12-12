import Link from "next/link";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { avancerCommande } from "@/lib/actions-panier";
import { formatPrix } from "@/lib/catalogue";
import { LIBELLES_STATUT, listerCommandesVendeur } from "@/lib/commandes";

export const metadata = { title: "Commandes reçues — Envolia" };
export const dynamic = "force-dynamic";

export default async function CommandesVendeur() {
  const { shop } = await boutiqueDuVendeur();
  const commandes = await listerCommandesVendeur(shop.id);

  return (
    <main className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="h3 fw-bold mb-0">Commandes reçues</h1>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Retour au tableau de bord
        </Link>
      </div>
      {commandes.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center text-body-secondary">
            Aucune commande reçue pour l&apos;instant.
          </div>
        </div>
      ) : (
        <div className="d-grid gap-3">
          {commandes.map((c) => (
            <div className="card border-0 shadow-sm" key={c.id}>
              <div className="card-header bg-body d-flex flex-wrap justify-content-between gap-2">
                <span className="fw-semibold">
                  Commande {c.numero} · {c.client.prenom ?? ""} {c.client.nom ?? ""}{" "}
                  <span className="text-body-secondary">({c.client.email})</span>
                </span>
                <span className="badge text-bg-primary">
                  {LIBELLES_STATUT[c.statut] ?? c.statut}
                </span>
              </div>
              <ul className="list-group list-group-flush">
                {c.items.map((i) => (
                  <li key={i.id} className="list-group-item d-flex justify-content-between">
                    <span>{i.nom} × {i.quantite}</span>
                    <span>{formatPrix(i.prixCents * i.quantite)}</span>
                  </li>
                ))}
              </ul>
              <div className="card-footer bg-body d-flex flex-wrap justify-content-between align-items-center gap-2">
                <span className="small text-body-secondary">
                  Total {formatPrix(c.totalCents)}
                  {c.commissionCents > 0 &&
                    ` · commission Envolia ${formatPrix(c.commissionCents)}`}
                  {" · source : "}
                  {c.source === "DOMAINE" ? "domaine propre" : "marketplace"}
                </span>
                <span className="d-flex gap-2">
                  {(c.statut === "payee" || c.statut === "payee_simulee") && (
                    <form action={avancerCommande.bind(null, c.id, "expediee")}>
                      <button className="btn btn-sm btn-primary" type="submit">
                        Marquer expédiée
                      </button>
                    </form>
                  )}
                  {c.statut === "expediee" && (
                    <form action={avancerCommande.bind(null, c.id, "livree")}>
                      <button className="btn btn-sm btn-primary" type="submit">
                        Marquer livrée
                      </button>
                    </form>
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

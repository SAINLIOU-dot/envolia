import Link from "next/link";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { annulerCommandeVendeur, avancerCommande } from "@/lib/actions-panier";
import { expedierCommande } from "@/lib/actions-livraison-promo";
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
                    <span>
                      {i.nom}
                      {i.varianteNom ? ` — ${i.varianteNom}` : ""} × {i.quantite}
                      {i.personnalisation && (
                        <span className="d-block small text-body-secondary">
                          Personnalisation : « {i.personnalisation} »
                        </span>
                      )}
                    </span>
                    <span>{formatPrix(i.prixCents * i.quantite)}</span>
                  </li>
                ))}
                {c.remiseCents > 0 && (
                  <li className="list-group-item d-flex justify-content-between text-success">
                    <span>Remise{c.codePromo ? ` (${c.codePromo})` : ""}</span>
                    <span>-{formatPrix(c.remiseCents)}</span>
                  </li>
                )}
                <li className="list-group-item d-flex justify-content-between">
                  <span>Livraison</span>
                  <span>
                    {c.fraisPortCents === 0 ? "0,00 €" : formatPrix(c.fraisPortCents)}
                  </span>
                </li>
              </ul>
              <div className="card-footer bg-body d-flex flex-wrap justify-content-between align-items-center gap-2">
                <span className="small text-body-secondary">
                  Total {formatPrix(c.totalCents)}
                  {c.commissionCents > 0 &&
                    ` · commission Envolia ${formatPrix(c.commissionCents)}`}
                  {" · source : "}
                  {c.source === "DOMAINE"
                    ? `domaine propre${c.sourceDetail ? ` (${c.sourceDetail})` : ""}`
                    : c.source === "DIRECT"
                      ? "client amené par vous (partage)"
                      : "marketplace"}
                </span>
                <span className="d-flex flex-wrap gap-2 align-items-center">
                  {(c.statut === "payee" ||
                    c.statut === "payee_simulee" ||
                    c.statut === "expediee") && (
                    <form
                      action={expedierCommande.bind(null, c.id)}
                      className="d-flex flex-wrap gap-1"
                    >
                      <input
                        type="text"
                        name="transporteur"
                        className="form-control form-control-sm"
                        style={{ maxWidth: "9rem" }}
                        placeholder="Transporteur"
                        defaultValue={c.transporteur ?? ""}
                        aria-label="Transporteur"
                      />
                      <input
                        type="text"
                        name="numeroSuivi"
                        className="form-control form-control-sm"
                        style={{ maxWidth: "11rem" }}
                        placeholder="N° de suivi"
                        defaultValue={c.numeroSuivi ?? ""}
                        aria-label="Numéro de suivi"
                      />
                      <button className="btn btn-sm btn-primary" type="submit">
                        {c.statut === "expediee"
                          ? "Mettre à jour le suivi"
                          : "Marquer expédiée"}
                      </button>
                    </form>
                  )}
                  {(c.statut === "payee" || c.statut === "payee_simulee") && (
                    <form action={annulerCommandeVendeur.bind(null, c.id)}>
                      <button className="btn btn-sm btn-outline-danger" type="submit">
                        Annuler la commande
                      </button>
                    </form>
                  )}
                  {c.statut === "expediee" && (
                    <form action={avancerCommande.bind(null, c.id, "livree")}>
                      <button className="btn btn-sm btn-outline-primary" type="submit">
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

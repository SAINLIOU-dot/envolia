import Link from "next/link";
import { formatPrix } from "@/lib/catalogue";
import { panierDetaille } from "@/lib/panier";
import { stripeConfigure } from "@/lib/stripe";
import {
  modifierQuantite,
  passerCommande,
  retirerDuPanier,
} from "@/lib/actions-panier";
import {
  appliquerCodePromo,
  retirerCodePromo,
} from "@/lib/actions-livraison-promo";
import { libelleLivraison } from "@/lib/tarification";

export const metadata = { title: "Panier — Envolia" };
export const dynamic = "force-dynamic";

export default async function Panier({
  searchParams,
}: {
  searchParams: Promise<{ remplace?: string; erreur?: string; annule?: string; promo?: string }>;
}) {
  const { remplace, erreur, annule, promo } = await searchParams;
  const detail = await panierDetaille();
  const simulation = !stripeConfigure();

  return (
    <main className="container py-4">
      <h1 className="h3 fw-bold mb-4">Mon panier</h1>

      {remplace && (
        <div className="alert alert-info" role="alert">
          Votre panier précédent a été remplacé : sur Envolia, un panier
          correspond à une seule boutique (un paiement par vendeur).
        </div>
      )}
      {annule && (
        <div className="alert alert-warning" role="alert">
          Paiement annulé. Votre commande en attente expirera automatiquement.
        </div>
      )}
      {promo === "vide" && (
        <div className="alert alert-warning" role="alert">
          Saisissez un code promo avant de l&apos;appliquer.
        </div>
      )}
      {erreur && (
        <div className="alert alert-danger" role="alert">
          {erreur === "vendeur-non-connecte"
            ? "Ce vendeur n'a pas encore terminé sa connexion Stripe : la commande est impossible pour l'instant."
            : erreur}
        </div>
      )}

      {!detail || detail.lignes.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center">
            <p className="text-body-secondary">Votre panier est vide.</p>
            <Link href="/#decouvrir" className="btn btn-primary">
              Découvrir les vitrines
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          <section className="col-lg-8">
            <p className="text-body-secondary">
              Boutique :{" "}
              <Link href={`/boutique/${detail.shop.slug}`}>{detail.shop.nom}</Link>
            </p>
            <div className="card">
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th scope="col">Produit</th>
                      <th scope="col" className="w-25">Quantité</th>
                      <th scope="col" className="text-end text-nowrap">Prix</th>
                      <th scope="col"><span className="visually-hidden">Retirer</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.lignes.map((l) => (
                      <tr
                        key={`${l.produit.id}-${l.variante?.id ?? ""}-${l.personnalisation ?? ""}`}
                      >
                        <td>
                          <div className="fw-semibold">{l.produit.nom}</div>
                          {l.variante && (
                            <div className="small text-body-secondary">
                              {l.produit.typeVariante
                                ? `${l.produit.typeVariante} : ${l.variante.nom}`
                                : l.variante.nom}
                            </div>
                          )}
                          {l.personnalisation && (
                            <div className="small text-body-secondary">
                              {l.produit.libellePersonnalisation ?? "Personnalisation"} :{" "}
                              « {l.personnalisation} »
                            </div>
                          )}
                          <div className="small text-body-secondary">
                            {formatPrix(l.prixUnitaireCents)} l&apos;unité
                          </div>
                          {!l.disponible && (
                            <span className="badge text-bg-danger">
                              Indisponible ou stock insuffisant
                            </span>
                          )}
                        </td>
                        <td>
                          <form
                            action={modifierQuantite.bind(
                              null,
                              l.produit.id,
                              l.variante?.id ?? null,
                              l.personnalisation,
                            )}
                            className="d-flex gap-1"
                          >
                            <input
                              key={l.quantite}
                              type="number"
                              name="quantite"
                              className="form-control"
                              defaultValue={l.quantite}
                              min="0"
                              max={l.stockDispo}
                              aria-label="Quantité"
                            />
                            <button className="btn btn-outline-secondary" type="submit">
                              OK
                            </button>
                          </form>
                        </td>
                        <td className="text-end text-nowrap">{formatPrix(l.sousTotalCents)}</td>
                        <td className="text-end">
                          <form
                            action={retirerDuPanier.bind(
                              null,
                              l.produit.id,
                              l.variante?.id ?? null,
                              l.personnalisation,
                            )}
                          >
                            <button className="btn btn-sm btn-outline-danger" type="submit">
                              Retirer
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <aside className="col-lg-4">
            <div className="card shadow-sm border-0">
              <div className="card-body">
                <h2 className="h5 mb-3">Récapitulatif</h2>
                <dl className="row mb-2">
                  <dt className="col-7 fw-normal">Sous-total produits</dt>
                  <dd className="col-5 text-end">{formatPrix(detail.sousTotalCents)}</dd>
                  {detail.remiseCents > 0 && (
                    <>
                      <dt className="col-7 fw-normal text-success">
                        Remise{detail.codePromo ? ` (${detail.codePromo})` : ""}
                      </dt>
                      <dd className="col-5 text-end text-success">
                        -{formatPrix(detail.remiseCents)}
                      </dd>
                    </>
                  )}
                  <dt className="col-7 fw-normal">Livraison</dt>
                  <dd className="col-5 text-end">
                    {detail.fraisPortCents === 0 &&
                    detail.shop.francoSeuilCents ? (
                      <span className="text-success fw-semibold">Offerte</span>
                    ) : detail.fraisPortCents === 0 ? (
                      <span>À confirmer</span>
                    ) : (
                      formatPrix(detail.fraisPortCents)
                    )}
                  </dd>
                  <dt className="col-7 border-top pt-2">Total</dt>
                  <dd className="col-5 text-end border-top pt-2 fw-bold">
                    {formatPrix(detail.totalCents)}
                  </dd>
                </dl>
                {detail.manquePourFrancoCents !== null && (
                  <div className="alert alert-info small py-2" role="alert">
                    Plus que {formatPrix(detail.manquePourFrancoCents)} d&apos;achat
                    pour la livraison offerte.
                  </div>
                )}
                <p className="small text-body-secondary">
                  {libelleLivraison(detail.shop, formatPrix)}. Totaux recalculés
                  côté serveur à partir des prix de la boutique.
                </p>
                <hr />
                {detail.codePromo && !detail.promoErreur ? (
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                    <span className="badge text-bg-success">
                      Code {detail.codePromo} appliqué
                    </span>
                    <form action={retirerCodePromo}>
                      <button type="submit" className="btn btn-sm btn-outline-secondary">
                        Retirer
                      </button>
                    </form>
                  </div>
                ) : (
                  <>
                    {detail.promoErreur && (
                      <div className="alert alert-danger small py-2" role="alert">
                        {detail.promoErreur}{" "}
                        <form action={retirerCodePromo} className="d-inline">
                          <button type="submit" className="btn btn-link btn-sm p-0 align-baseline">
                            Retirer le code
                          </button>
                        </form>
                      </div>
                    )}
                    <form action={appliquerCodePromo} className="input-group mb-3">
                      <input
                        type="text"
                        name="codePromo"
                        className="form-control text-uppercase"
                        placeholder="Code promo"
                        aria-label="Code promo"
                        maxLength={20}
                      />
                      <button type="submit" className="btn btn-outline-primary">
                        Appliquer
                      </button>
                    </form>
                  </>
                )}
                {simulation && (
                  <div className="alert alert-warning small" role="alert">
                    <strong>Mode simulation</strong> : aucun paiement réel.
                    La commande sera créée comme « payée (simulation) »
                    tant que les clés Stripe ne sont pas renseignées.
                  </div>
                )}
                <form action={passerCommande} className="d-grid">
                  <button className="btn btn-primary btn-lg" type="submit">
                    {simulation ? "Commander (simulation)" : "Payer avec Stripe"}
                  </button>
                </form>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

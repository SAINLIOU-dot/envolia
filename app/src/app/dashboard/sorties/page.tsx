import Link from "next/link";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { annulerSortie, demanderSortie } from "@/lib/actions-sorties";
import {
  tauxCommissionDirectPct,
  tauxCommissionPct,
} from "@/lib/commandes";
import { prisma } from "@/lib/prisma";
import {
  LIBELLES_OPTION_SORTIE,
  LIBELLES_STATUT_SORTIE,
  listerDemandesSortie,
} from "@/lib/sorties";

export const metadata = { title: "Mes options de sortie — Envolia" };
export const dynamic = "force-dynamic";

const BADGES_STATUT: Record<string, string> = {
  DEMANDEE: "text-bg-warning",
  EN_COURS: "text-bg-info",
  TERMINEE: "text-bg-success",
  ANNULEE: "text-bg-secondary",
};

export default async function MesOptionsDeSortie({
  searchParams,
}: {
  searchParams: Promise<{ demande?: string; annulee?: string; erreur?: string }>;
}) {
  const { shop } = await boutiqueDuVendeur();
  const { demande, annulee, erreur } = await searchParams;
  const [domaines, demandes] = await Promise.all([
    prisma.domain.findMany({
      where: { shopId: shop.id },
      orderBy: { createdAt: "asc" },
    }),
    listerDemandesSortie(shop.id),
  ]);
  const domaineActif = domaines.find(
    (d) => d.statut === "actif" && d.verifie,
  );
  const commission = tauxCommissionPct();
  const commissionDirecte = tauxCommissionDirectPct();

  return (
    <main className="container py-4" style={{ maxWidth: "62rem" }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 fw-bold mb-0">Mes options de sortie</h1>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Retour au tableau de bord
        </Link>
      </div>
      <p className="text-body-secondary">
        La promesse Envolia : <strong>jamais enfermé</strong>. Votre
        catalogue, vos commandes et votre vitrine vous appartiennent. Voici
        les trois portes de sortie, leur état réel pour votre boutique, et
        comment les emprunter. Rien n&apos;est automatique : une demande
        ouvre un échange, elle ne ferme ni n&apos;efface rien.
      </p>

      {demande && (
        <div className="alert alert-success" role="alert">
          Demande enregistrée. Nous reviendrons vers vous pour la traiter
          avec vous, étape par étape. Votre boutique continue de fonctionner
          normalement en attendant.
        </div>
      )}
      {annulee && (
        <div className="alert alert-info" role="alert">
          Demande annulée. Vous restez libre de repartir quand vous voulez.
        </div>
      )}
      {erreur && (
        <div className="alert alert-danger" role="alert">
          Choisissez une des trois options ci-dessous.
        </div>
      )}

      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="card h-100 shadow-sm">
            <div className="card-body d-flex flex-column">
              <h2 className="h5 card-title">
                1. Boutique autonome sur mon domaine
              </h2>
              <p className="card-text text-body-secondary flex-grow-1">
                Votre boutique vit sur votre propre domaine, gérée par vous.
                Vous partez avec vos données (exports ci-dessous) et votre
                clientèle ; Envolia ne vous retient pas.
              </p>
              <p className="mb-2">
                {domaineActif ? (
                  <span className="badge text-bg-success">
                    Domaine actif : {domaineActif.hostname}
                  </span>
                ) : domaines.length > 0 ? (
                  <span className="badge text-bg-warning">
                    Domaine en attente de branchement
                  </span>
                ) : (
                  <span className="badge text-bg-secondary">
                    Aucun domaine enregistré
                  </span>
                )}
              </p>
              <Link href="/dashboard/domaine" className="btn btn-outline-primary">
                Gérer mon domaine
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100 shadow-sm">
            <div className="card-body d-flex flex-column">
              <h2 className="h5 card-title">
                2. Duplicata (vitrine + mon domaine)
              </h2>
              <p className="card-text text-body-secondary flex-grow-1">
                Vous gardez votre vitrine Envolia <em>et</em> la même boutique
                sur votre domaine. Les ventes venues de votre domaine ou de
                votre lien de partage sont tracées comme « directes ».
                {commission > 0
                  ? commissionDirecte < commission
                    ? ` Commission actuelle : ${commission} % via la marketplace, ${commissionDirecte} % en direct.`
                    : ` Commission actuelle : ${commission} % (même taux en direct pour l'instant).`
                  : " Aucune commission n'est prélevée pour l'instant (taux non décidé)."}
              </p>
              <p className="mb-2">
                {domaineActif ? (
                  <span className="badge text-bg-success">
                    Duplicata actif sur {domaineActif.hostname}
                  </span>
                ) : (
                  <span className="badge text-bg-secondary">
                    Pas encore de domaine actif
                  </span>
                )}
              </p>
              <Link href="/dashboard/domaine" className="btn btn-outline-primary">
                Brancher mon domaine
              </Link>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card h-100 shadow-sm">
            <div className="card-body d-flex flex-column">
              <h2 className="h5 card-title">
                3. Délocalisation (partir ailleurs)
              </h2>
              <p className="card-text text-body-secondary flex-grow-1">
                Exportez tout et réimportez chez un autre hébergeur ou CMS
                (Shopify, WooCommerce…). Inclus : produits, variantes, prix,
                stocks, commandes, clients, codes promo, thème/blocs.
                Exclu : les photos téléversées sans URL publique ne passent
                pas dans les CSV Shopify/WooCommerce (elles sont dans
                l&apos;export JSON), et les avis/messagerie restent sur
                Envolia.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <a href="/api/export?format=json" className="btn btn-primary btn-sm">
                  Export complet (JSON)
                </a>
                <a href="/api/export?format=shopify" className="btn btn-outline-primary btn-sm">
                  Produits Shopify (CSV)
                </a>
                <a href="/api/export?format=woocommerce" className="btn btn-outline-primary btn-sm">
                  Produits WooCommerce (CSV)
                </a>
                <a href="/api/export?format=csv-produits" className="btn btn-outline-secondary btn-sm">
                  Produits (CSV)
                </a>
                <a href="/api/export?format=csv-commandes" className="btn btn-outline-secondary btn-sm">
                  Commandes (CSV)
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 card-title">Demander une sortie</h2>
          <p className="text-body-secondary">
            Cette demande ne supprime <strong>rien</strong> et ne ferme pas
            votre boutique. Elle nous dit quelle porte vous voulez
            emprunter ; le traitement se fait avec vous, et toute
            suppression définitive de données n&apos;aura lieu qu&apos;avec
            votre confirmation explicite, plus tard.
          </p>
          <form action={demanderSortie}>
            <div className="mb-3">
              <label htmlFor="option" className="form-label">
                Option choisie
              </label>
              <select id="option" name="option" className="form-select" required defaultValue="">
                <option value="" disabled>
                  Choisissez une option…
                </option>
                {Object.entries(LIBELLES_OPTION_SORTIE).map(([valeur, libelle]) => (
                  <option key={valeur} value={valeur}>
                    {libelle}
                  </option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label htmlFor="message" className="form-label">
                Message (optionnel)
              </label>
              <textarea
                id="message"
                name="message"
                className="form-control"
                rows={3}
                maxLength={2000}
                placeholder="Ex. : je veux brancher ma boutique sur www.mon-atelier.fr le mois prochain…"
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Envoyer ma demande
            </button>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <h2 className="h5 card-title">Mes demandes</h2>
          {demandes.length === 0 ? (
            <p className="text-body-secondary mb-0">
              Aucune demande pour l&apos;instant — et c&apos;est très bien
              aussi. La porte reste ouverte.
            </p>
          ) : (
            <ul className="list-group list-group-flush">
              {demandes.map((d) => (
                <li
                  key={d.id}
                  className="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 px-0"
                >
                  <div>
                    <div className="fw-semibold">
                      {LIBELLES_OPTION_SORTIE[d.option] ?? d.option}{" "}
                      <span className={`badge ${BADGES_STATUT[d.status] ?? "text-bg-secondary"}`}>
                        {LIBELLES_STATUT_SORTIE[d.status] ?? d.status}
                      </span>
                    </div>
                    <small className="text-body-secondary">
                      Demandée le {d.createdAt.toLocaleDateString("fr-FR")}
                      {d.message ? ` · « ${d.message} »` : ""}
                    </small>
                  </div>
                  {d.status === "DEMANDEE" && (
                    <form action={annulerSortie.bind(null, d.id)}>
                      <button type="submit" className="btn btn-sm btn-outline-danger">
                        Annuler ma demande
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}

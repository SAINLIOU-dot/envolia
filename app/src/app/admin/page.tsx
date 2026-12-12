import Link from "next/link";
import {
  listerBoutiquesAdmin,
  listerDemandesSortieAdmin,
  listerDomainesAdmin,
  vuePlateforme,
} from "@/lib/admin";
import {
  activerDomaine,
  adminConnecte,
  changerStatutSortie,
  desactiverDomaine,
} from "@/lib/actions-admin";
import { formatPrix } from "@/lib/catalogue";
import {
  LIBELLES_OPTION_SORTIE,
  LIBELLES_STATUT_SORTIE,
} from "@/lib/sorties";

export const metadata = { title: "Administration — Envolia" };
export const dynamic = "force-dynamic";

const BADGES_SORTIE: Record<string, string> = {
  DEMANDEE: "text-bg-warning",
  EN_COURS: "text-bg-info",
  TERMINEE: "text-bg-success",
  ANNULEE: "text-bg-secondary",
};

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ sortie?: string; domaine?: string }>;
}) {
  // Rôle relu en base ; tout non-admin reçoit un 404.
  const admin = await adminConnecte();
  const { sortie, domaine } = await searchParams;
  const [vue, boutiques, demandes, domaines] = await Promise.all([
    vuePlateforme(admin.role),
    listerBoutiquesAdmin(admin.role),
    listerDemandesSortieAdmin(admin.role),
    listerDomainesAdmin(admin.role),
  ]);

  const tuiles: [string, string][] = [
    ["Utilisateurs", String(vue.nbUtilisateurs)],
    ["Vendeurs", String(vue.nbVendeurs)],
    ["Boutiques", String(vue.nbBoutiques)],
    ["Produits publiés", String(vue.produitsPublies)],
    ["Commandes", String(vue.nbCommandes)],
    ["Sorties en attente", String(vue.sortiesEnAttente)],
    ["Domaines en attente", String(vue.domainesEnAttente)],
  ];

  return (
    <main className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 fw-bold mb-0">Administration Envolia</h1>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Mon tableau de bord
        </Link>
      </div>

      {sortie && (
        <div className="alert alert-success" role="alert">
          Statut de la demande de sortie mis à jour.
        </div>
      )}
      {domaine && (
        <div className="alert alert-success" role="alert">
          Domaine {domaine === "actif" ? "activé : il sert maintenant la vitrine du vendeur." : "remis en attente."}
        </div>
      )}

      <div className="row g-2 text-center mb-4">
        {tuiles.map(([libelle, valeur]) => (
          <div className="col-6 col-md-3 col-xl" key={libelle}>
            <div className="border rounded p-2 h-100 bg-body">
              <div className="fw-bold fs-5">{valeur}</div>
              <small className="text-body-secondary">{libelle}</small>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="card h-100 shadow-sm">
            <div className="card-body">
              <h2 className="h5 card-title">CA plateforme réel (Stripe)</h2>
              <p className="mb-1">
                <strong>{formatPrix(vue.reel.caCents)}</strong> hors frais de
                port · {vue.reel.nbCommandes} commande(s) payée(s)
              </p>
              <p className="text-body-secondary mb-0">
                Commissions encaissées : {formatPrix(vue.reel.commissionCents)}
              </p>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card h-100 shadow-sm">
            <div className="card-body">
              <h2 className="h5 card-title">CA en simulation</h2>
              <p className="mb-1">
                <strong>{formatPrix(vue.simulation.caCents)}</strong> hors
                frais de port · {vue.simulation.nbCommandes} commande(s)
                simulée(s)
              </p>
              <p className="text-body-secondary mb-0">
                Argent fictif tant que Stripe n&apos;est pas branché : ne
                jamais le compter comme encaissé (garde-fou financement).
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 card-title">Demandes de sortie</h2>
          {demandes.length === 0 ? (
            <p className="text-body-secondary mb-0">Aucune demande.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Boutique</th>
                    <th scope="col">Option</th>
                    <th scope="col">Message</th>
                    <th scope="col">Demandée le</th>
                    <th scope="col">Statut</th>
                    <th scope="col">Traiter</th>
                  </tr>
                </thead>
                <tbody>
                  {demandes.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <Link href={`/boutique/${d.shop.slug}`}>{d.shop.nom}</Link>
                        <div className="small text-body-secondary">
                          {d.shop.owner.email}
                        </div>
                      </td>
                      <td>{LIBELLES_OPTION_SORTIE[d.option] ?? d.option}</td>
                      <td className="small">{d.message ?? "—"}</td>
                      <td>{d.createdAt.toLocaleDateString("fr-FR")}</td>
                      <td>
                        <span className={`badge ${BADGES_SORTIE[d.status] ?? "text-bg-secondary"}`}>
                          {LIBELLES_STATUT_SORTIE[d.status] ?? d.status}
                        </span>
                      </td>
                      <td>
                        <form
                          action={changerStatutSortie.bind(null, d.id)}
                          className="d-flex gap-1"
                        >
                          <select
                            name="statut"
                            className="form-select form-select-sm"
                            defaultValue={d.status}
                            aria-label="Nouveau statut"
                          >
                            {Object.entries(LIBELLES_STATUT_SORTIE).map(
                              ([valeur, libelle]) => (
                                <option key={valeur} value={valeur}>
                                  {libelle}
                                </option>
                              ),
                            )}
                          </select>
                          <button type="submit" className="btn btn-sm btn-primary">
                            OK
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="small text-body-secondary mt-2 mb-0">
            Rappel : traiter une sortie ne supprime rien automatiquement.
            Toute suppression de données exige la confirmation explicite du
            vendeur.
          </p>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 card-title">Domaines vendeurs</h2>
          {domaines.length === 0 ? (
            <p className="text-body-secondary mb-0">
              Aucun domaine enregistré par les vendeurs.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Domaine</th>
                    <th scope="col">Boutique</th>
                    <th scope="col">État</th>
                    <th scope="col">Depuis le</th>
                    <th scope="col" className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {domaines.map((d) => {
                    const actif = d.statut === "actif" && d.verifie;
                    return (
                      <tr key={d.id}>
                        <td className="fw-semibold">{d.hostname}</td>
                        <td>
                          <Link href={`/boutique/${d.shop.slug}`}>
                            {d.shop.nom}
                          </Link>
                        </td>
                        <td>
                          {actif ? (
                            <span className="badge text-bg-success">Actif</span>
                          ) : (
                            <span className="badge text-bg-warning">
                              En attente (DNS + Vercel à vérifier)
                            </span>
                          )}
                        </td>
                        <td>{d.createdAt.toLocaleDateString("fr-FR")}</td>
                        <td className="text-end">
                          {actif ? (
                            <form action={desactiverDomaine.bind(null, d.id)}>
                              <button type="submit" className="btn btn-sm btn-outline-danger">
                                Désactiver
                              </button>
                            </form>
                          ) : (
                            <form action={activerDomaine.bind(null, d.id)}>
                              <button type="submit" className="btn btn-sm btn-success">
                                Vérifier et activer
                              </button>
                            </form>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="small text-body-secondary mt-2 mb-0">
            N&apos;activez qu&apos;après avoir branché le domaine côté
            hébergeur et constaté la propagation DNS (CNAME + TXT du vendeur).
          </p>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <h2 className="h5 card-title">Boutiques</h2>
          {boutiques.length === 0 ? (
            <p className="text-body-secondary mb-0">Aucune boutique.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Boutique</th>
                    <th scope="col">Vendeur</th>
                    <th scope="col">SIRET</th>
                    <th scope="col">Produits</th>
                    <th scope="col">Commandes</th>
                    <th scope="col">CA (hors port)</th>
                    <th scope="col">Stripe</th>
                  </tr>
                </thead>
                <tbody>
                  {boutiques.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <Link href={`/boutique/${b.slug}`}>{b.nom}</Link>
                        <div className="small text-body-secondary">
                          /boutique/{b.slug}
                        </div>
                      </td>
                      <td className="small">{b.owner.email}</td>
                      <td>
                        {b.siret ?? "—"}{" "}
                        {b.siretVerifie && (
                          <span className="badge text-bg-success">vérifié</span>
                        )}
                      </td>
                      <td>{b._count.products}</td>
                      <td>{b._count.orders}</td>
                      <td>{formatPrix(b.caCents)}</td>
                      <td>{b.stripeStatut}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

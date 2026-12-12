import Link from "next/link";
import DomaineForm from "@/components/DomaineForm";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { retirerDomaine } from "@/lib/actions-domaine";
import { instructionsDns } from "@/lib/domaine";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Mon domaine — Envolia" };
export const dynamic = "force-dynamic";

export default async function MonDomaine({
  searchParams,
}: {
  searchParams: Promise<{ ajoute?: string; retire?: string }>;
}) {
  const { shop } = await boutiqueDuVendeur();
  const { ajoute, retire } = await searchParams;
  const domaines = await prisma.domain.findMany({
    where: { shopId: shop.id },
    orderBy: { createdAt: "asc" },
  });

  return (
    <main className="container py-4" style={{ maxWidth: "56rem" }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="h3 fw-bold mb-0">Mon domaine</h1>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Retour au tableau de bord
        </Link>
      </div>

      <p className="text-body-secondary">
        Votre vitrine Envolia peut aussi vivre sur votre propre domaine
        (option duplicata) : même boutique, même catalogue, et les ventes
        venues de votre domaine sont tracées comme telles. Enregistrez votre
        domaine, puis branchez les deux enregistrements DNS ci-dessous chez
        votre registrar. L&apos;activation finale est faite par Envolia une
        fois le DNS propagé.
      </p>

      {ajoute && (
        <div className="alert alert-success" role="alert">
          Domaine enregistré. Branchez maintenant les enregistrements DNS
          indiqués ci-dessous chez votre registrar.
        </div>
      )}
      {retire && (
        <div className="alert alert-info" role="alert">
          Domaine retiré. Votre vitrine reste accessible sur Envolia.
        </div>
      )}

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 card-title">Enregistrer un domaine</h2>
          <DomaineForm />
        </div>
      </div>

      {domaines.map((domaine) => (
        <div className="card shadow-sm mb-4" key={domaine.id}>
          <div className="card-body">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <h2 className="h5 card-title mb-0">{domaine.hostname}</h2>
              {domaine.statut === "actif" && domaine.verifie ? (
                <span className="badge text-bg-success">Actif</span>
              ) : (
                <span className="badge text-bg-warning">
                  En attente de branchement
                </span>
              )}
            </div>
            {domaine.statut === "actif" && domaine.verifie ? (
              <p className="text-body-secondary mb-3">
                Votre domaine sert votre vitrine. Les commandes passées depuis
                ce domaine sont tracées « domaine propre ».
              </p>
            ) : (
              <>
                <p className="text-body-secondary">
                  Créez ces deux enregistrements chez votre registrar, puis
                  prévenez Envolia : nous activerons le domaine après
                  vérification (propagation DNS : de quelques minutes à 48 h).
                </p>
                <div className="table-responsive mb-3">
                  <table className="table table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th scope="col">Type</th>
                        <th scope="col">Nom</th>
                        <th scope="col">Valeur</th>
                      </tr>
                    </thead>
                    <tbody>
                      {instructionsDns(
                        domaine.hostname,
                        domaine.tokenVerification ?? "",
                      ).map((ligne) => (
                        <tr key={ligne.type}>
                          <td className="fw-semibold">{ligne.type}</td>
                          <td>
                            <code>{ligne.nom}</code>
                            <div className="small text-body-secondary">
                              {ligne.explication}
                            </div>
                          </td>
                          <td>
                            <code className="text-break">{ligne.valeur}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <form action={retirerDomaine.bind(null, domaine.id)}>
              <button type="submit" className="btn btn-sm btn-outline-danger">
                Retirer ce domaine
              </button>
            </form>
          </div>
        </div>
      ))}
    </main>
  );
}

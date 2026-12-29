import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { formatPrix } from "@/lib/catalogue";
import { LIBELLES_STATUT, libelleSourceCommande, listerCommandesClient } from "@/lib/commandes";

export const metadata = { title: "Mes commandes — Envolia" };
export const dynamic = "force-dynamic";

export default async function MesCommandes({
  searchParams,
}: {
  searchParams: Promise<{ simulation?: string; succes?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const { simulation, succes } = await searchParams;
  const commandes = await listerCommandesClient(session.user.id);

  return (
    <main className="container py-4">
      <h1 className="h3 fw-bold mb-4">Mes commandes</h1>
      {simulation && (
        <div className="alert alert-success" role="alert">
          Commande confirmée en <strong>mode simulation</strong> : aucun
          paiement réel n&apos;a été effectué.
        </div>
      )}
      {succes && (
        <div className="alert alert-success" role="alert">
          Merci ! Votre paiement est en cours de confirmation par Stripe.
        </div>
      )}
      {commandes.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 text-center">
            <p className="text-body-secondary">Vous n&apos;avez pas encore de commande.</p>
            <Link href="/#decouvrir" className="btn btn-primary">
              Découvrir les vitrines
            </Link>
          </div>
        </div>
      ) : (
        <div className="d-grid gap-3">
          {commandes.map((c) => (
            <div className="card border-0 shadow-sm" key={c.id}>
              <div className="card-header bg-body d-flex flex-wrap justify-content-between gap-2">
                <span className="fw-semibold">
                  Commande {c.numero} ·{" "}
                  <Link href={`/boutique/${c.shop.slug}`}>{c.shop.nom}</Link>
                </span>
                <span className="d-flex flex-wrap gap-1">
                  <span className="badge text-bg-light border">
                    {libelleSourceCommande(c.source)}
                  </span>
                  <span className="badge text-bg-primary">
                    {LIBELLES_STATUT[c.statut] ?? c.statut}
                  </span>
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
                {c.numeroSuivi && (
                  <li className="list-group-item">
                    <span className="text-body-secondary">Suivi d&apos;expédition : </span>
                    <strong>{c.numeroSuivi}</strong>
                    {c.transporteur ? ` (${c.transporteur})` : ""}
                  </li>
                )}
              </ul>
              <div className="card-footer bg-body d-flex justify-content-between">
                <span className="text-body-secondary small">
                  {c.createdAt.toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Europe/Paris",
                  })}
                </span>
                <strong>Total : {formatPrix(c.totalCents)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

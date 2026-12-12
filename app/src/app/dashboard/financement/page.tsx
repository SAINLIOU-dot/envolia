import Link from "next/link";
import SimulateurFinancement from "@/components/SimulateurFinancement";
import { IconeCoche } from "@/components/Icones";
import { boutiqueDuVendeur } from "@/lib/actions-produits";
import { formatPrix } from "@/lib/catalogue";
import { evaluerEligibilite } from "@/lib/financement";
import { indicateursFinancement } from "@/lib/statistiques";
import { stripeConfigure } from "@/lib/stripe";

export const metadata = { title: "Financement — Envolia" };
export const dynamic = "force-dynamic";

export default async function Financement() {
  const { shop } = await boutiqueDuVendeur();
  const indicateurs = await indicateursFinancement(shop.id);
  const eligibilite = evaluerEligibilite(indicateurs);

  return (
    <main className="container py-4" style={{ maxWidth: "62rem" }}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 fw-bold mb-0">Financement de votre boutique</h1>
        <Link href="/dashboard" className="btn btn-outline-secondary">
          Retour au tableau de bord
        </Link>
      </div>
      <p className="text-body-secondary">
        Quand une boutique a prouvé qu&apos;elle vend, Envolia pourra lui
        avancer une petite somme pour accélérer (matériel, stock,
        communication), remboursée en pourcentage de ses ventes jusqu&apos;à
        un plafond fixé à l&apos;avance. Cette page est un{" "}
        <strong>simulateur en lecture seule</strong> : elle montre où vous en
        êtes par rapport aux critères, sans aucun engagement.
      </p>
      <div className="alert alert-info">
        <strong>Ce n&apos;est pas une offre de financement.</strong> Aucune
        somme ne peut être demandée ni versée depuis cette page. Le
        financement ne démarrera qu&apos;après validation juridique et
        humaine, et uniquement avec de l&apos;argent déjà encaissé par la
        plateforme — jamais avec de la dette.
        {!stripeConfigure() &&
          " Note : les paiements sont encore en mode simulation, vos chiffres ci-dessous incluent ces commandes simulées."}
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <h2 className="h5 card-title mb-0">Votre éligibilité indicative</h2>
            <span
              className={`badge fs-6 ${eligibilite.eligible ? "text-bg-success" : "text-bg-secondary"}`}
            >
              {eligibilite.eligible
                ? `Éligible à une simulation jusqu'à ${formatPrix(eligibilite.montantMaxCents)}`
                : "Pas encore éligible"}
            </span>
          </div>
          <div
            className="progress mb-3"
            role="progressbar"
            aria-valuenow={eligibilite.score}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Score d'éligibilité"
          >
            <div
              className={`progress-bar ${eligibilite.eligible ? "bg-success" : ""}`}
              style={{ width: `${eligibilite.score}%` }}
            >
              {eligibilite.score} / 100
            </div>
          </div>
          <div className="row g-2 text-center mb-3">
            <div className="col-6 col-md-3">
              <div className="border rounded p-2 h-100">
                <div className="fw-bold">
                  {formatPrix(indicateurs.ca30JoursCents)}
                </div>
                <small className="text-body-secondary">CA 30 jours</small>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="border rounded p-2 h-100">
                <div className="fw-bold">
                  {formatPrix(indicateurs.ca90JoursCents)}
                </div>
                <small className="text-body-secondary">CA 90 jours</small>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="border rounded p-2 h-100">
                <div className="fw-bold">
                  {formatPrix(indicateurs.ca180JoursCents)}
                </div>
                <small className="text-body-secondary">CA 180 jours</small>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="border rounded p-2 h-100">
                <div className="fw-bold">
                  {formatPrix(eligibilite.caMensuelMoyenCents)}
                </div>
                <small className="text-body-secondary">
                  CA mensuel moyen (90 j)
                </small>
              </div>
            </div>
          </div>
          <ul className="list-group list-group-flush">
            {eligibilite.criteres.map((critere) => (
              <li key={critere.id} className="list-group-item px-0">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <span className="fw-semibold d-flex align-items-center gap-2">
                    {critere.ok ? (
                      <span className="text-success">
                        <IconeCoche taille={18} />
                      </span>
                    ) : (
                      <span className="badge text-bg-warning">À atteindre</span>
                    )}
                    {critere.libelle}
                  </span>
                  <span className="small text-body-secondary">
                    Vous : {critere.valeur} · Seuil : {critere.seuil}
                  </span>
                </div>
                {!critere.ok && (
                  <small className="text-body-secondary d-block mt-1">
                    {critere.conseil}
                  </small>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {eligibilite.eligible ? (
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5 card-title">Simuler une micro-avance</h2>
            <p className="text-body-secondary">
              Fourchette pilote : de {formatPrix(eligibilite.montantMinCents)}{" "}
              à {formatPrix(eligibilite.montantMaxCents)} (jamais plus
              d&apos;un mois de votre CA moyen). Remboursement en pourcentage
              de vos ventes, plafond total de 1,3× le montant, durée maximale
              de 36 mois.
            </p>
            <SimulateurFinancement
              montantMinCents={eligibilite.montantMinCents}
              montantMaxCents={eligibilite.montantMaxCents}
              caMensuelCents={eligibilite.caMensuelMoyenCents}
            />
          </div>
        </div>
      ) : (
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5 card-title">Comment y arriver</h2>
            <p className="text-body-secondary mb-2">
              Il vous manque{" "}
              {eligibilite.criteres.filter((c) => !c.ok).length} critère(s)
              ci-dessus. Ce sont vos ventes réelles qui comptent, pas des
              promesses : publiez vos produits avec de belles photos,
              partagez votre lien boutique, répondez vite aux messages.
              Revenez ici quand vos chiffres auront progressé — le simulateur
              se met à jour tout seul.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Link href="/dashboard/produits" className="btn btn-primary">
                Mes produits
              </Link>
              <Link href="/dashboard/personnalisation" className="btn btn-outline-primary">
                Gérer ma vitrine
              </Link>
              <Link href="/dashboard" className="btn btn-outline-secondary">
                Mes conseils de vente
              </Link>
            </div>
          </div>
        </div>
      )}

      <p className="small text-body-secondary">
        Règles de prudence Envolia : micro-avances de 500 à 2 000 € pour les
        premiers pilotes, plafond de remboursement bas (1,3×), remboursement
        qui s&apos;arrête si les ventes s&apos;arrêtent, durée maximale de
        3 ans sans dette éternelle, et jamais d&apos;argent avancé qui
        n&apos;ait d&apos;abord été encaissé. Le cadre juridique français du
        financement devra être validé avant le premier euro avancé.
      </p>
    </main>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  BORNES_SIMULATEUR,
  simulerTarifs,
  type SourceVente,
} from "@/lib/tarifs";

// Formatage local : ne pas importer catalogue.ts (Prisma) côté client.
function formatPrix(prixCents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(prixCents / 100);
}

function formatPct(pct: number): string {
  return `${pct.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} %`;
}

/**
 * Simulateur public de commission : curseurs prix / commandes / taux,
 * choix de la source de la vente, comparaison Etsy et Amazon Handmade
 * sur le même panier. Graphique en barres CSS/Bootstrap, aucune lib.
 * Les taux de départ sont ceux affichés sur la page (envisagés ou en
 * vigueur selon l'environnement) et restent modifiables pour tester.
 */
export default function SimulateurTarifs({
  tauxMarketplaceInitialPct,
  tauxDirectInitialPct,
}: {
  tauxMarketplaceInitialPct: number;
  tauxDirectInitialPct: number;
}) {
  const [prixEuros, setPrixEuros] = useState(45);
  const [commandes, setCommandes] = useState(20);
  const [source, setSource] = useState<SourceVente>("marketplace");
  const [tauxMarketplace, setTauxMarketplace] = useState(tauxMarketplaceInitialPct);
  const [tauxDirect, setTauxDirect] = useState(tauxDirectInitialPct);

  const simulation = useMemo(
    () =>
      simulerTarifs({
        prixCents: prixEuros * 100,
        commandesParMois: commandes,
        source,
        tauxMarketplacePct: tauxMarketplace,
        tauxDirectPct: tauxDirect,
      }),
    [prixEuros, commandes, source, tauxMarketplace, tauxDirect],
  );

  // Si le taux en vigueur sort des bornes de test, le curseur s'élargit
  // pour pouvoir l'afficher tel quel.
  const tauxMarketplaceMin = Math.min(
    BORNES_SIMULATEUR.tauxMarketplaceMinPct,
    tauxMarketplaceInitialPct,
  );
  const tauxMarketplaceMax = Math.max(
    BORNES_SIMULATEUR.tauxMarketplaceMaxPct,
    tauxMarketplaceInitialPct,
  );
  const tauxDirectMin = Math.min(
    BORNES_SIMULATEUR.tauxDirectMinPct,
    tauxDirectInitialPct,
  );
  const tauxDirectMax = Math.max(
    BORNES_SIMULATEUR.tauxDirectMaxPct,
    tauxDirectInitialPct,
  );

  const maxVendeurMois = Math.max(
    ...simulation.comparaisons.map((c) => c.vendeurMoisCents),
    1,
  );

  return (
    <div>
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="mb-4">
            <label htmlFor="sim-prix" className="form-label fw-semibold">
              Prix de vente moyen : {formatPrix(simulation.prixCents)}
            </label>
            <input
              id="sim-prix"
              type="range"
              className="form-range"
              min={BORNES_SIMULATEUR.prixMinCents / 100}
              max={BORNES_SIMULATEUR.prixMaxCents / 100}
              step={1}
              value={prixEuros}
              onChange={(e) => setPrixEuros(Number(e.target.value))}
            />
            <div className="d-flex justify-content-between small text-body-secondary">
              <span>5 €</span>
              <span>200 €</span>
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="sim-commandes" className="form-label fw-semibold">
              Commandes par mois : {simulation.commandesParMois}
            </label>
            <input
              id="sim-commandes"
              type="range"
              className="form-range"
              min={BORNES_SIMULATEUR.commandesMin}
              max={BORNES_SIMULATEUR.commandesMax}
              step={1}
              value={commandes}
              onChange={(e) => setCommandes(Number(e.target.value))}
            />
            <div className="d-flex justify-content-between small text-body-secondary">
              <span>1</span>
              <span>200</span>
            </div>
          </div>

          <fieldset className="mb-4">
            <legend className="form-label fw-semibold float-none fs-6">
              D&apos;où vient le client ?
            </legend>
            <div className="btn-group w-100" role="group" aria-label="Source de la vente">
              <button
                type="button"
                className={`btn ${source === "marketplace" ? "btn-primary" : "btn-outline-primary"}`}
                aria-pressed={source === "marketplace"}
                onClick={() => setSource("marketplace")}
              >
                Marketplace Envolia
              </button>
              <button
                type="button"
                className={`btn ${source === "directe" ? "btn-primary" : "btn-outline-primary"}`}
                aria-pressed={source === "directe"}
                onClick={() => setSource("directe")}
              >
                Vente directe
              </button>
            </div>
            <p className="small text-body-secondary mt-2 mb-0">
              Vente directe : client venu par votre domaine propre ou votre lien
              de partage. Vous avez amené le client, la commission est réduite.
            </p>
          </fieldset>

          <div className="mb-3">
            <label htmlFor="sim-taux-marketplace" className="form-label fw-semibold">
              Taux marketplace testé : {formatPct(simulation.tauxMarketplacePct)}
            </label>
            <input
              id="sim-taux-marketplace"
              type="range"
              className="form-range"
              min={tauxMarketplaceMin}
              max={tauxMarketplaceMax}
              step={0.5}
              value={tauxMarketplace}
              onChange={(e) => setTauxMarketplace(Number(e.target.value))}
            />
          </div>
          <div>
            <label htmlFor="sim-taux-direct" className="form-label fw-semibold">
              Taux vente directe testé : {formatPct(simulation.tauxDirectPct)}
            </label>
            <input
              id="sim-taux-direct"
              type="range"
              className="form-range"
              min={tauxDirectMin}
              max={tauxDirectMax}
              step={0.5}
              value={tauxDirect}
              onChange={(e) => setTauxDirect(Number(e.target.value))}
            />
            <p className="small text-body-secondary mb-0">
              Déplacez les taux pour tester d&apos;autres hypothèses : rien
              n&apos;est enregistré, c&apos;est une simulation.
            </p>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="row g-3 mb-4">
            <div className="col-sm-6">
              <div className="card border-primary h-100">
                <div className="card-body">
                  <p className="text-body-secondary small mb-1">
                    Vous touchez, par vente
                  </p>
                  <p className="fs-3 fw-bold text-primary mb-1">
                    {formatPrix(simulation.vendeurParVenteCents)}
                  </p>
                  <p className="small mb-0">
                    sur {formatPrix(simulation.prixCents)} · commission Envolia{" "}
                    {formatPrix(simulation.commissionParVenteCents)} (
                    {formatPct(simulation.tauxAppliquePct)})
                  </p>
                </div>
              </div>
            </div>
            <div className="col-sm-6">
              <div className="card border-primary h-100">
                <div className="card-body">
                  <p className="text-body-secondary small mb-1">
                    Vous touchez, par mois
                  </p>
                  <p className="fs-3 fw-bold text-primary mb-1">
                    {formatPrix(simulation.vendeurMoisCents)}
                  </p>
                  <p className="small mb-0">
                    sur {formatPrix(simulation.caMoisCents)} de ventes · commission{" "}
                    {formatPrix(simulation.commissionMoisCents)} par mois
                  </p>
                </div>
              </div>
            </div>
          </div>

          <h3 className="h6 fw-bold">Ce que vous touchez par mois, à ventes égales</h3>
          <div className="d-grid gap-3">
            {simulation.comparaisons.map((c) => (
              <div key={c.id}>
                <div className="d-flex flex-wrap justify-content-between gap-2 small mb-1">
                  <span className={c.id === "envolia" ? "fw-bold" : undefined}>
                    {c.nom}
                    {c.id === "envolia"
                      ? ` (${formatPct(simulation.tauxAppliquePct)})`
                      : ` (frais ≈ ${formatPct(c.tauxEffectifPct)})`}
                  </span>
                  <span>
                    <strong>{formatPrix(c.vendeurMoisCents)}</strong>
                    <span className="text-body-secondary">
                      {" "}
                      · frais {formatPrix(c.fraisMoisCents)}
                    </span>
                  </span>
                </div>
                <div
                  className="progress"
                  role="progressbar"
                  aria-label={`${c.nom} : vous touchez ${formatPrix(c.vendeurMoisCents)} par mois`}
                  aria-valuenow={Math.round((c.vendeurMoisCents / maxVendeurMois) * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  style={{ height: "1rem" }}
                >
                  <div
                    className={`progress-bar ${c.id === "envolia" ? "bg-primary" : "bg-secondary"}`}
                    style={{ width: `${(c.vendeurMoisCents / maxVendeurMois) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="small text-body-secondary mt-3 mb-0">
            Hypothèses de comparaison, vérifiées le 12 décembre 2026 : Etsy
            France = 6,5 % de transaction + 4 % + 0,30 € de paiement + 1,14 %
            de frais réglementaires + fiche 0,20 $ (≈ 0,18 €) par vente, soit
            environ 12,7 % tout compris sur un panier de 45 € ; +15 % si la
            vente vient de la publicité externe d&apos;Etsy. Amazon Handmade =
            12,37 % de frais de vente. Frais de port exclus des deux côtés :
            chez Envolia, la commission ne porte jamais sur la livraison et se
            calcule après remise promo.
          </p>
        </div>
      </div>
    </div>
  );
}

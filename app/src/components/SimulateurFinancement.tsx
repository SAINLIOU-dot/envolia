"use client";

import { useMemo, useState } from "react";
// Formatage local : ne pas importer catalogue.ts (Prisma) côté client.
function formatPrix(prixCents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(prixCents / 100);
}
import {
  SEUILS_FINANCEMENT,
  simulerFinancement,
} from "@/lib/financement";

/**
 * Simulateur interactif (lecture seule) : curseurs montant et % de
 * remboursement, tableau mois par mois. Aucune demande n'est envoyée.
 */
export default function SimulateurFinancement({
  montantMinCents,
  montantMaxCents,
  caMensuelCents,
}: {
  montantMinCents: number;
  montantMaxCents: number;
  caMensuelCents: number;
}) {
  const [montantEuros, setMontantEuros] = useState(
    Math.round(montantMaxCents / 100),
  );
  const [pct, setPct] = useState<number>(
    SEUILS_FINANCEMENT.remboursementPctDefaut,
  );
  const simulation = useMemo(
    () =>
      simulerFinancement({
        montantCents: montantEuros * 100,
        remboursementPct: pct,
        caMensuelCents,
      }),
    [montantEuros, pct, caMensuelCents],
  );
  const lignesAffichees = simulation.lignes.filter(
    (l) => l.mois <= 12 || l.mois % 6 === 0 || l.resteCents === 0,
  );

  return (
    <div>
      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <label htmlFor="montant" className="form-label fw-semibold">
            Montant simulé : {formatPrix(montantEuros * 100)}
          </label>
          <input
            id="montant"
            type="range"
            className="form-range"
            min={Math.round(montantMinCents / 100)}
            max={Math.round(montantMaxCents / 100)}
            step={50}
            value={montantEuros}
            onChange={(e) => setMontantEuros(Number(e.target.value))}
          />
          <div className="d-flex justify-content-between small text-body-secondary">
            <span>{formatPrix(montantMinCents)}</span>
            <span>{formatPrix(montantMaxCents)}</span>
          </div>
        </div>
        <div className="col-md-6">
          <label htmlFor="pct" className="form-label fw-semibold">
            Remboursement : {pct} % de votre CA mensuel
          </label>
          <input
            id="pct"
            type="range"
            className="form-range"
            min={SEUILS_FINANCEMENT.remboursementPctMin}
            max={SEUILS_FINANCEMENT.remboursementPctMax}
            step={1}
            value={pct}
            onChange={(e) => setPct(Number(e.target.value))}
          />
          <div className="d-flex justify-content-between small text-body-secondary">
            <span>{SEUILS_FINANCEMENT.remboursementPctMin} % (doux)</span>
            <span>{SEUILS_FINANCEMENT.remboursementPctMax} % (rapide)</span>
          </div>
        </div>
      </div>

      <div className="row g-2 text-center mb-3">
        <div className="col-6 col-md-3">
          <div className="border rounded p-2 h-100">
            <div className="fw-bold">{formatPrix(simulation.capCents)}</div>
            <small className="text-body-secondary">
              Plafond total à rembourser (1,3×)
            </small>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="border rounded p-2 h-100">
            <div className="fw-bold">
              {formatPrix(simulation.remboursementMensuelCents)}
            </div>
            <small className="text-body-secondary">
              Par mois, au CA actuel
            </small>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="border rounded p-2 h-100">
            <div className="fw-bold">
              {simulation.dureeEstimeeMois ?? "—"} mois
            </div>
            <small className="text-body-secondary">Durée estimée</small>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="border rounded p-2 h-100">
            <div className="fw-bold">{SEUILS_FINANCEMENT.dureeMaxMois} mois</div>
            <small className="text-body-secondary">
              Durée maximale, quoi qu&apos;il arrive
            </small>
          </div>
        </div>
      </div>

      {!simulation.capAtteintDansDelai && (
        <div className="alert alert-warning">
          Au CA actuel, le plafond ne serait pas atteint en{" "}
          {SEUILS_FINANCEMENT.dureeMaxMois} mois : il resterait{" "}
          {formatPrix(simulation.resteApresLongStopCents)}. Dans le modèle
          Envolia, ce reste est une perte acceptée par la plateforme, pas
          une dette qui vous suit — mais une avance plus petite ou un %
          plus élevé serait plus sain pour les deux parties.
        </div>
      )}

      <div className="table-responsive">
        <table className="table table-sm align-middle mb-0">
          <thead className="table-light">
            <tr>
              <th scope="col">Mois</th>
              <th scope="col" className="text-end">Remboursé ce mois</th>
              <th scope="col" className="text-end">Total remboursé</th>
              <th scope="col" className="text-end">Reste jusqu&apos;au plafond</th>
            </tr>
          </thead>
          <tbody>
            {lignesAffichees.map((l) => (
              <tr key={l.mois}>
                <td>{l.mois}</td>
                <td className="text-end">{formatPrix(l.remboursementCents)}</td>
                <td className="text-end">{formatPrix(l.cumuleCents)}</td>
                <td className="text-end">{formatPrix(l.resteCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small text-body-secondary mt-2 mb-0">
        Hypothèse : CA mensuel constant de {formatPrix(caMensuelCents)} (votre
        moyenne des 90 derniers jours). En réalité, le remboursement suit
        vos ventes : mois faible, remboursement faible ; mois sans vente,
        remboursement nul.
      </p>
    </div>
  );
}

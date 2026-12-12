"use client";

import { useState } from "react";
import { IconeCoche } from "@/components/Icones";
import { PORTES_SORTIE, formatPct, type PorteSortie } from "@/lib/tremplin";

/**
 * Sélecteur interactif des trois portes « jamais enfermé » (page
 * /tremplin) : boutons accessibles (aria-pressed), panneau annoncé en
 * aria-live, classes Bootstrap uniquement. Le taux direct affiché pour
 * le duplicata vient de tauxAffiches() côté serveur, jamais codé en dur.
 */
export default function SelecteurPortes({
  tauxDirectPct,
}: {
  tauxDirectPct: number;
}) {
  const [selection, setSelection] = useState<PorteSortie["id"]>("duplicata");
  const porte = PORTES_SORTIE.find((p) => p.id === selection) ?? PORTES_SORTIE[0];

  return (
    <div>
      <div
        className="d-flex flex-wrap gap-2 mb-4"
        role="group"
        aria-label="Choisir une porte de sortie à explorer"
      >
        {PORTES_SORTIE.map((p, index) => (
          <button
            key={p.id}
            type="button"
            className={`btn btn-lg ${p.id === selection ? "btn-primary" : "btn-outline-primary"}`}
            aria-pressed={p.id === selection}
            onClick={() => setSelection(p.id)}
          >
            {index + 1}. {p.titre}
          </button>
        ))}
      </div>

      <div className="card border-primary shadow-sm rounded-4" aria-live="polite">
        <div className="card-body p-4 p-md-5">
          <h3 className="h4 fw-bold">{porte.titre}</h3>
          <p className="lead fs-6">{porte.accroche}</p>
          <div className="row g-4">
            <div className="col-md-5">
              <h4 className="h6 fw-bold text-uppercase text-body-secondary">
                Pour qui
              </h4>
              <p className="mb-0">{porte.pourQui}</p>
              {porte.id === "duplicata" && (
                <p className="mt-3 mb-0">
                  <span className="badge text-bg-primary fs-6">
                    {formatPct(tauxDirectPct)} sur vos ventes directes
                  </span>
                </p>
              )}
            </div>
            <div className="col-md-7">
              <h4 className="h6 fw-bold text-uppercase text-body-secondary">
                Ce que vous gardez
              </h4>
              <ul className="list-unstyled d-grid gap-2 mb-0">
                {porte.vousGardez.map((ligne) => (
                  <li key={ligne} className="d-flex gap-2">
                    <IconeCoche
                      taille={20}
                      className="text-primary flex-shrink-0 mt-1"
                    />
                    <span>{ligne}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="alert alert-light border mt-4 mb-0" role="note">
            <strong>À savoir, en toute transparence :</strong> {porte.aSavoir}
          </div>
        </div>
      </div>
    </div>
  );
}

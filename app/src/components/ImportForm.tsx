"use client";

import Link from "next/link";
import { useState } from "react";
import { actionApercuImport, actionImporter } from "@/lib/actions-import";
import {
  MAX_IMPORT_LIGNES,
  MAX_IMPORT_OCTETS,
  MODELE_CSV_ENVOLIA,
  type FormatImport,
  type LigneImport,
} from "@/lib/import-catalogue";
import type { RapportImport } from "@/lib/importer";
import { IconeImport } from "./Icones";

function prix(cents: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
}

/**
 * Import catalogue en deux temps : choix du fichier + aperçu ligne par
 * ligne (valides, erreurs, doublons), puis confirmation. Les produits
 * arrivent en brouillon par défaut, pour relecture avant publication.
 */
export default function ImportForm() {
  const [format, setFormat] = useState<FormatImport>("envolia");
  const [texte, setTexte] = useState("");
  const [nomFichier, setNomFichier] = useState("");
  const [lignes, setLignes] = useState<LigneImport[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [publier, setPublier] = useState(false);
  const [rapport, setRapport] = useState<RapportImport | null>(null);
  const [enCours, setEnCours] = useState(false);

  const modeleUrl = `data:text/csv;charset=utf-8,${encodeURIComponent("﻿" + MODELE_CSV_ENVOLIA)}`;

  async function choisirFichier(fichier: File | undefined) {
    setRapport(null);
    setLignes(null);
    setErreur("");
    if (!fichier) return;
    if (fichier.size > MAX_IMPORT_OCTETS) {
      setErreur("Fichier trop lourd : 2 Mo maximum.");
      return;
    }
    setNomFichier(fichier.name);
    setTexte(await fichier.text());
  }

  async function apercu() {
    setEnCours(true);
    setErreur("");
    setRapport(null);
    try {
      const resultat = await actionApercuImport(texte, format);
      if (resultat.erreurGlobale) {
        setErreur(resultat.erreurGlobale);
        setLignes(null);
      } else {
        setLignes(resultat.lignes);
      }
    } catch {
      setErreur("Aperçu impossible pour le moment, réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  async function confirmer() {
    setEnCours(true);
    setErreur("");
    try {
      const resultat = await actionImporter(texte, format, publier);
      if (resultat.erreurGlobale) {
        setErreur(resultat.erreurGlobale);
      } else {
        setRapport(resultat);
        setLignes(null);
      }
    } catch {
      setErreur("Import impossible pour le moment, réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  const valides = lignes?.filter((l) => l.erreurs.length === 0).length ?? 0;

  return (
    <div>
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h5 fw-bold d-flex align-items-center gap-2">
            <IconeImport taille={20} /> 1. Choisissez votre fichier
          </h2>
          <div className="row g-3 align-items-end">
            <div className="col-md-4">
              <label htmlFor="format-import" className="form-label fw-semibold">
                Format du fichier
              </label>
              <select
                id="format-import"
                className="form-select"
                value={format}
                onChange={(e) => {
                  setFormat(e.target.value as FormatImport);
                  setLignes(null);
                }}
              >
                <option value="envolia">CSV Envolia</option>
                <option value="etsy">Export Etsy (fiches produits)</option>
              </select>
            </div>
            <div className="col-md-5">
              <label htmlFor="fichier-import" className="form-label fw-semibold">
                Fichier CSV (2 Mo, {MAX_IMPORT_LIGNES} produits max)
              </label>
              <input
                id="fichier-import"
                type="file"
                accept=".csv,text/csv"
                className="form-control"
                onChange={(e) => choisirFichier(e.target.files?.[0])}
              />
            </div>
            <div className="col-md-3 d-grid">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!texte || enCours}
                onClick={apercu}
              >
                {enCours ? "Analyse…" : "Voir l'aperçu"}
              </button>
            </div>
          </div>
          {nomFichier && (
            <p className="small text-body-secondary mt-2 mb-0">Fichier : {nomFichier}</p>
          )}
          {format === "envolia" ? (
            <div className="small text-body-secondary mt-3">
              <p className="mb-1">
                Colonnes attendues : <code>nom;description;prix;stock;categorie;photo_url</code>{" "}
                (point-virgule ou virgule, prix en euros « 12,50 » ou « 12.50 », photo en
                https://… ou vide).
              </p>
              <a href={modeleUrl} download="modele-import-envolia.csv" className="btn btn-sm btn-outline-primary">
                Télécharger le modèle CSV
              </a>
            </div>
          ) : (
            <p className="small text-body-secondary mt-3 mb-0">
              Dans Etsy : Boutique → Paramètres → Options → « Télécharger les données »,
              fichier des fiches produits (colonnes TITLE, DESCRIPTION, PRICE, QUANTITY,
              IMAGE1…). Le premier tag devient la catégorie.
            </p>
          )}
          {erreur && (
            <div className="alert alert-danger mt-3 mb-0" role="alert">
              {erreur}
            </div>
          )}
        </div>
      </div>

      {lignes && (
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5 fw-bold">2. Vérifiez l&apos;aperçu</h2>
            <p className="text-body-secondary">
              {valides} produit{valides > 1 ? "s" : ""} valide{valides > 1 ? "s" : ""} sur{" "}
              {lignes.length} ligne{lignes.length > 1 ? "s" : ""}. Les lignes en erreur et les
              doublons exacts de nom seront ignorés.
            </p>
            <div className="table-responsive" style={{ maxHeight: "26rem", overflowY: "auto" }}>
              <table className="table table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col">Ligne</th>
                    <th scope="col">Produit</th>
                    <th scope="col">Prix</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Catégorie</th>
                    <th scope="col">État</th>
                  </tr>
                </thead>
                <tbody>
                  {lignes.map((l) => (
                    <tr key={l.ligne} className={l.erreurs.length ? "table-danger" : undefined}>
                      <td>{l.ligne}</td>
                      <td className="fw-semibold">
                        {l.nom || <span className="text-body-secondary">(sans nom)</span>}
                      </td>
                      <td>{l.prixCents > 0 ? prix(l.prixCents) : "—"}</td>
                      <td>{l.stock}</td>
                      <td>{l.categorie || "—"}</td>
                      <td className="small">
                        {l.erreurs.length > 0 ? (
                          <span className="text-danger">{l.erreurs.join(" ")}</span>
                        ) : (
                          <>
                            <span className="badge text-bg-success">Prêt</span>
                            {l.avertissements.length > 0 && (
                              <span className="d-block text-body-secondary mt-1">
                                {l.avertissements.join(" ")}
                              </span>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="form-check mt-3">
              <input
                id="publier-direct"
                type="checkbox"
                className="form-check-input"
                checked={publier}
                onChange={(e) => setPublier(e.target.checked)}
              />
              <label htmlFor="publier-direct" className="form-check-label">
                Publier directement (sinon, import en brouillon pour relecture — recommandé)
              </label>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg mt-3"
              disabled={enCours || valides === 0}
              onClick={confirmer}
            >
              {enCours
                ? "Import en cours…"
                : `Importer ${valides} produit${valides > 1 ? "s" : ""}${publier ? " et publier" : " en brouillon"}`}
            </button>
          </div>
        </div>
      )}

      {rapport && (
        <div className="card shadow-sm border-success">
          <div className="card-body">
            <h2 className="h5 fw-bold">Import terminé</h2>
            <p>
              <strong>{rapport.importes}</strong> produit{rapport.importes > 1 ? "s" : ""}{" "}
              importé{rapport.importes > 1 ? "s" : ""}
              {rapport.publies ? " et publié(s) sur votre vitrine" : " en brouillon : relisez-les puis publiez"}.
              {rapport.ignores.length > 0 &&
                ` ${rapport.ignores.length} ligne${rapport.ignores.length > 1 ? "s" : ""} ignorée${rapport.ignores.length > 1 ? "s" : ""}.`}
            </p>
            {rapport.ignores.length > 0 && (
              <ul className="small text-body-secondary">
                {rapport.ignores.map((i) => (
                  <li key={`${i.ligne}-${i.nom}`}>
                    Ligne {i.ligne} — {i.nom} : {i.raison}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/dashboard/produits" className="btn btn-primary">
              Voir mes produits
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

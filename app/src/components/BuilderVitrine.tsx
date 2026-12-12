"use client";

import { useState, useTransition } from "react";
import {
  CATALOGUE_BLOCS,
  blocParDefaut,
  type Bloc,
  type TypeBloc,
} from "@/lib/blocs";
import { enregistrerBlocs } from "@/lib/actions-produits";

/**
 * Mode « building » de la vitrine, sur le principe d'Odoo Website :
 * - palette de blocs à gauche, on les glisse-dépose dans la page (ou clic pour ajouter)
 * - les blocs se réordonnent par glisser-déposer (poignée ⠿) ou boutons ↑ ↓
 * - clic sur un bloc = panneau d'options (titre, texte, image, bouton)
 * - « Enregistrer » publie la composition sur la vitrine publique
 */
export default function BuilderVitrine({
  blocsInitiaux,
  couleur,
  slug,
  nomBoutique,
}: {
  blocsInitiaux: Bloc[];
  couleur: string;
  slug: string;
  nomBoutique: string;
}) {
  const [blocs, setBlocs] = useState<Bloc[]>(blocsInitiaux);
  const [selection, setSelection] = useState<string | null>(null);
  const [survol, setSurvol] = useState<number | null>(null); // index d'insertion survolé
  const [message, setMessage] = useState<{ type: "ok" | "erreur"; texte: string } | null>(null);
  const [enCours, demarrer] = useTransition();

  const blocSel = blocs.find((b) => b.id === selection) ?? null;

  function inserer(bloc: Bloc, index: number) {
    setBlocs((bs) => {
      const copie = bs.filter((b) => b.id !== bloc.id);
      copie.splice(Math.max(0, Math.min(index, copie.length)), 0, bloc);
      return copie;
    });
    setSelection(bloc.id);
    setMessage(null);
  }

  function ajouter(type: TypeBloc) {
    inserer(blocParDefaut(type), blocs.length);
  }

  function deplacer(id: string, delta: number) {
    setBlocs((bs) => {
      const i = bs.findIndex((b) => b.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= bs.length) return bs;
      const copie = [...bs];
      [copie[i], copie[j]] = [copie[j], copie[i]];
      return copie;
    });
    setMessage(null);
  }

  function modifier(id: string, champ: keyof Bloc, valeur: string) {
    setBlocs((bs) => bs.map((b) => (b.id === id ? { ...b, [champ]: valeur } : b)));
    setMessage(null);
  }

  function supprimer(id: string) {
    setBlocs((bs) => bs.filter((b) => b.id !== id));
    if (selection === id) setSelection(null);
    setMessage(null);
  }

  function dupliquer(bloc: Bloc) {
    inserer({ ...bloc, id: Math.random().toString(36).slice(2, 10) }, blocs.findIndex((b) => b.id === bloc.id) + 1);
  }

  function enregistrer() {
    demarrer(async () => {
      const r = await enregistrerBlocs(blocs);
      setMessage(
        r.erreur
          ? { type: "erreur", texte: r.erreur }
          : { type: "ok", texte: "Vitrine enregistrée et publiée." },
      );
    });
  }

  // --- Glisser-déposer (HTML5, comme Odoo : palette -> page, et réordre dans la page) ---
  function debutGlisserPalette(e: React.DragEvent, type: TypeBloc) {
    e.dataTransfer.setData("application/x-envolia-bloc", JSON.stringify({ nouveau: type }));
    e.dataTransfer.effectAllowed = "copy";
  }
  function debutGlisserBloc(e: React.DragEvent, id: string) {
    e.dataTransfer.setData("application/x-envolia-bloc", JSON.stringify({ existant: id }));
    e.dataTransfer.effectAllowed = "move";
  }
  function deposer(e: React.DragEvent, index: number) {
    e.preventDefault();
    setSurvol(null);
    try {
      const data = JSON.parse(e.dataTransfer.getData("application/x-envolia-bloc"));
      if (data.nouveau) inserer(blocParDefaut(data.nouveau as TypeBloc), index);
      else if (data.existant) {
        const bloc = blocs.find((b) => b.id === data.existant);
        if (bloc) inserer(bloc, index);
      }
    } catch {
      /* dépôt non reconnu : on ignore */
    }
  }
  const zoneDepot = (index: number) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setSurvol(index);
    },
    onDragLeave: () => setSurvol((s) => (s === index ? null : s)),
    onDrop: (e: React.DragEvent) => deposer(e, index),
  });

  const nomType = (t: TypeBloc) => CATALOGUE_BLOCS.find((c) => c.type === t)?.nom ?? t;

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="badge text-bg-primary">Mode building</span>
        <span className="text-body-secondary small">
          Glissez les blocs dans la page, cliquez dessus pour les modifier, puis enregistrez.
        </span>
        <div className="ms-auto d-flex gap-2">
          <a href={`/boutique/${slug}`} target="_blank" rel="noreferrer" className="btn btn-outline-secondary">
            Voir la vitrine
          </a>
          <button type="button" className="btn btn-primary" onClick={enregistrer} disabled={enCours}>
            {enCours ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.type === "ok" ? "alert-success" : "alert-danger"}`} role="status">
          {message.texte}
          {message.type === "ok" && (
            <>
              {" "}
              <a href={`/boutique/${slug}`} className="alert-link">Voir ma vitrine publique</a>
            </>
          )}
        </div>
      )}

      <div className="row g-3 align-items-start">
        {/* Palette de blocs (principe Odoo) */}
        <aside className="col-lg-3">
          <div className="card sticky-top" style={{ top: "1rem" }}>
            <div className="card-header fw-semibold">Blocs</div>
            <div className="list-group list-group-flush">
              {CATALOGUE_BLOCS.map((c) => (
                <button
                  key={c.type}
                  type="button"
                  draggable
                  onDragStart={(e) => debutGlisserPalette(e, c.type)}
                  onClick={() => ajouter(c.type)}
                  className="list-group-item list-group-item-action d-flex gap-2 align-items-start"
                  title="Glisser dans la page, ou cliquer pour ajouter en bas"
                  style={{ cursor: "grab" }}
                >
                  <span aria-hidden="true">{c.icone}</span>
                  <span>
                    <span className="fw-semibold d-block">{c.nom}</span>
                    <small className="text-body-secondary">{c.description}</small>
                  </span>
                </button>
              ))}
            </div>
            <div className="card-footer small text-body-secondary">
              Astuce : glissez un bloc entre deux sections pour le placer exactement où vous voulez.
            </div>
          </div>

          {/* Options du bloc sélectionné (principe Odoo) */}
          {blocSel && (
            <div className="card mt-3 border-primary">
              <div className="card-header fw-semibold d-flex justify-content-between align-items-center">
                Options : {nomType(blocSel.type)}
                <button type="button" className="btn-close" aria-label="Fermer les options" onClick={() => setSelection(null)} />
              </div>
              <div className="card-body">
                <label className="form-label" htmlFor="bloc-titre">Titre</label>
                <input
                  id="bloc-titre"
                  className="form-control mb-3"
                  value={blocSel.titre}
                  maxLength={140}
                  onChange={(e) => modifier(blocSel.id, "titre", e.target.value)}
                />
                {blocSel.type !== "produits" && (
                  <>
                    <label className="form-label" htmlFor="bloc-texte">
                      Texte{blocSel.type === "avantages" ? " (3 points séparés par | )" : ""}
                    </label>
                    <textarea
                      id="bloc-texte"
                      className="form-control mb-3"
                      rows={3}
                      value={blocSel.texte}
                      maxLength={2000}
                      onChange={(e) => modifier(blocSel.id, "texte", e.target.value)}
                    />
                  </>
                )}
                {(blocSel.type === "banniere" || blocSel.type === "image") && (
                  <>
                    <label className="form-label" htmlFor="bloc-image">URL de l&apos;image (https://…)</label>
                    <input
                      id="bloc-image"
                      className="form-control mb-3"
                      value={blocSel.imageUrl}
                      placeholder="https://…"
                      onChange={(e) => modifier(blocSel.id, "imageUrl", e.target.value)}
                    />
                  </>
                )}
                {(blocSel.type === "banniere" || blocSel.type === "appel") && (
                  <>
                    <label className="form-label" htmlFor="bloc-bouton">Texte du bouton</label>
                    <input
                      id="bloc-bouton"
                      className="form-control mb-3"
                      value={blocSel.boutonTexte}
                      maxLength={60}
                      onChange={(e) => modifier(blocSel.id, "boutonTexte", e.target.value)}
                    />
                  </>
                )}
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => dupliquer(blocSel)}>
                    Dupliquer
                  </button>
                  {blocSel.type !== "produits" && (
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => supprimer(blocSel.id)}>
                      Supprimer le bloc
                    </button>
                  )}
                </div>
                {blocSel.type === "produits" && (
                  <p className="small text-body-secondary mt-2 mb-0">
                    La grille produits est le cœur de votre vitrine : elle ne peut pas être supprimée, mais vous pouvez la déplacer.
                  </p>
                )}
              </div>
            </div>
          )}
        </aside>

        {/* Page en construction */}
        <section className="col-lg-9">
          <div className="border rounded-3 bg-body-tertiary p-2">
            <div className="text-center text-body-secondary small py-1">
              {nomBoutique} — aperçu de votre vitrine (l&apos;en-tête de la boutique reste fixe)
            </div>
            {blocs.map((bloc, i) => (
              <div key={bloc.id}>
                <div
                  {...zoneDepot(i)}
                  className={`rounded ${survol === i ? "bg-primary bg-opacity-25" : ""}`}
                  style={{ height: survol === i ? "1.5rem" : "0.5rem", transition: "height .15s" }}
                  aria-hidden="true"
                />
                <article
                  onClick={() => setSelection(bloc.id)}
                  className={`card mb-0 ${selection === bloc.id ? "border-primary border-2 shadow" : ""}`}
                  style={{ cursor: "pointer" }}
                  aria-label={`Bloc ${nomType(bloc.type)}`}
                >
                  <div className="card-header d-flex align-items-center gap-2 py-1 bg-body">
                    <span
                      draggable
                      onDragStart={(e) => debutGlisserBloc(e, bloc.id)}
                      className="text-body-secondary px-1"
                      style={{ cursor: "grab" }}
                      title="Glisser pour déplacer le bloc"
                      aria-label="Poignée de déplacement"
                    >
                      ⠿
                    </span>
                    <strong className="small">{nomType(bloc.type)}</strong>
                    <span className="ms-auto d-flex gap-1">
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={(e) => { e.stopPropagation(); deplacer(bloc.id, -1); }} aria-label="Monter le bloc">↑</button>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={(e) => { e.stopPropagation(); deplacer(bloc.id, 1); }} aria-label="Descendre le bloc">↓</button>
                      {bloc.type !== "produits" && (
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={(e) => { e.stopPropagation(); supprimer(bloc.id); }} aria-label="Supprimer le bloc">✕</button>
                      )}
                    </span>
                  </div>
                  <div className="card-body">
                    <ApercuBloc bloc={bloc} couleur={couleur} nomBoutique={nomBoutique} />
                  </div>
                </article>
              </div>
            ))}
            <div
              {...zoneDepot(blocs.length)}
              className={`rounded text-center text-body-secondary small py-3 mt-1 border border-dashed ${survol === blocs.length ? "bg-primary bg-opacity-25" : ""}`}
            >
              Déposez un bloc ici pour l&apos;ajouter en bas de la page
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Aperçu simplifié mais fidèle d'un bloc dans le builder. */
function ApercuBloc({ bloc, couleur, nomBoutique }: { bloc: Bloc; couleur: string; nomBoutique: string }) {
  switch (bloc.type) {
    case "banniere":
      return (
        <div className="text-white text-center rounded p-4" style={{ background: bloc.imageUrl ? `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)), url(${bloc.imageUrl}) center/cover` : couleur }}>
          <div className="h4 fw-bold">{bloc.titre || nomBoutique}</div>
          {bloc.texte && <p className="mb-2">{bloc.texte}</p>}
          {bloc.boutonTexte && <span className="btn btn-light btn-sm">{bloc.boutonTexte}</span>}
        </div>
      );
    case "produits":
      return (
        <div>
          <div className="h5 fw-bold mb-2">{bloc.titre || "Nos produits"}</div>
          <div className="row row-cols-3 g-2">
            {[1, 2, 3].map((n) => (
              <div className="col" key={n}>
                <div className="ratio ratio-4x3 bg-body-secondary rounded" />
                <div className="placeholder-glow mt-1"><span className="placeholder col-8" /></div>
              </div>
            ))}
          </div>
          <small className="text-body-secondary">Vos produits publiés s&apos;afficheront ici, avec catégories et tri.</small>
        </div>
      );
    case "texte":
      return (
        <div>
          {bloc.titre && <div className="h5 fw-bold">{bloc.titre}</div>}
          <p className="text-body-secondary mb-0">{bloc.texte || "Votre texte…"}</p>
        </div>
      );
    case "image":
      return (
        <div>
          {bloc.titre && <div className="h5 fw-bold text-center">{bloc.titre}</div>}
          {bloc.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bloc.imageUrl} alt={bloc.titre} className="img-fluid rounded w-100" style={{ maxHeight: "12rem", objectFit: "cover" }} />
          ) : (
            <div className="ratio ratio-21x9 bg-body-secondary rounded d-flex align-items-center justify-content-center">
              <span className="text-body-secondary">Ajoutez une URL d&apos;image dans les options</span>
            </div>
          )}
        </div>
      );
    case "avantages": {
      const points = bloc.texte.split("|").map((s) => s.trim()).filter(Boolean).slice(0, 3);
      return (
        <div className="text-center">
          {bloc.titre && <div className="h5 fw-bold mb-2">{bloc.titre}</div>}
          <div className="row">
            {(points.length ? points : ["Fait main", "Livraison soignée", "Retours faciles"]).map((p) => (
              <div className="col-4" key={p}><span style={{ color: couleur }}>✓</span> <strong className="small">{p}</strong></div>
            ))}
          </div>
        </div>
      );
    }
    case "appel":
      return (
        <div className="text-white rounded p-3 d-flex flex-wrap align-items-center gap-2" style={{ backgroundColor: couleur }}>
          <div className="me-auto">
            <div className="fw-bold">{bloc.titre}</div>
            {bloc.texte && <small className="opacity-75">{bloc.texte}</small>}
          </div>
          {bloc.boutonTexte && <span className="btn btn-light btn-sm">{bloc.boutonTexte}</span>}
        </div>
      );
    case "contact":
      return (
        <div className="text-center border rounded p-3">
          <div className="h5 fw-bold">{bloc.titre || "Une question ?"}</div>
          {bloc.texte && <p className="text-body-secondary mb-0">{bloc.texte}</p>}
        </div>
      );
  }
}

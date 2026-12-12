"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  CATALOGUE_BLOCS,
  MAX_BLOCS,
  blocParDefaut,
  type Bloc,
  type TypeBloc,
} from "@/lib/blocs";
import { enregistrerBlocs } from "@/lib/actions-produits";
import { DESIGNS, genererDepuisDescription, type Design } from "@/lib/designs";
import { compresserImage, imageValide } from "@/lib/images";
import { IconeAlignCentre, IconeAlignDroite, IconeAlignGauche, IconeAnnuler, IconeBureau, IconeCoche, IconeDescendre, IconeFermer, IconeMobile, IconeMonter, IconePoignee, IconeRefaire, MiniatureBloc, MiniatureDesign, IconeImage } from "@/components/Icones";

/**
 * Mode « building » de la vitrine, sur le principe d'Odoo Website :
 * - palette de blocs à gauche, on les glisse-dépose dans la page (ou clic pour ajouter)
 * - les blocs se réordonnent par glisser-déposer (poignée ⠿) ou boutons ↑ ↓
 * - clic sur un bloc = panneau d'options (titre, texte, image, bouton)
 * - « Enregistrer » publie la composition sur la vitrine publique
 */
export type ProduitApercu = { id: string; nom: string; prixCents: number; publie: boolean; photo: string | null };

export default function BuilderVitrine({
  blocsInitiaux,
  couleur: couleurInitiale,
  themeInitial = "classique",
  slug,
  nomBoutique,
  produits = [],
}: {
  blocsInitiaux: Bloc[];
  couleur: string;
  themeInitial?: string;
  slug: string;
  nomBoutique: string;
  produits?: ProduitApercu[];
}) {
  const [blocs, setBlocs] = useState<Bloc[]>(blocsInitiaux);
  const [selection, setSelection] = useState<string | null>(null);
  const [survol, setSurvol] = useState<number | null>(null); // index d'insertion survolé
  const [message, setMessage] = useState<{ type: "ok" | "erreur"; texte: string } | null>(null);
  const [enCours, demarrer] = useTransition();
  const [appareil, setAppareil] = useState<"bureau" | "mobile">("bureau");
  const [modifie, setModifie] = useState(false);
  const [historique, setHistorique] = useState<Bloc[][]>([]);
  const [couleur, setCouleur] = useState(couleurInitiale);
  const [themeNom, setThemeNom] = useState(themeInitial);
  const [descriptionAssistant, setDescriptionAssistant] = useState("");
  const [resumeAssistant, setResumeAssistant] = useState<string[] | null>(null);
  const [futur, setFutur] = useState<Bloc[][]>([]);
  const optionsRef = useRef<HTMLDivElement>(null);
  const fichierPhotoRef = useRef<HTMLInputElement>(null);
  const blocPhotoRef = useRef<string | null>(null);

  // Quand un bloc est sélectionné, amener le panneau Options dans le champ
  // de vision (il est sous la palette, souvent hors écran). On ne défile pas
  // si l'utilisateur est en train d'écrire dans un champ de l'aperçu.
  useEffect(() => {
    if (!selection) return;
    const actif = document.activeElement;
    if (actif && (actif.tagName === "INPUT" || actif.tagName === "TEXTAREA")) return;
    optionsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selection]);

  function ouvrirSelecteurPhoto(blocId: string) {
    blocPhotoRef.current = blocId;
    setSelection(blocId);
    fichierPhotoRef.current?.click();
  }

  function appliquer(nouveaux: Bloc[]) {
    setHistorique((h) => [...h.slice(-29), blocs]);
    setFutur([]);
    setBlocs(nouveaux);
    setModifie(true);
    setMessage(null);
  }
  function annuler() {
    const precedent = historique[historique.length - 1];
    if (!precedent) return;
    setFutur((f) => [blocs, ...f]);
    setHistorique((h) => h.slice(0, -1));
    setBlocs(precedent);
    setModifie(true);
  }
  function refaire() {
    const suivant = futur[0];
    if (!suivant) return;
    setHistorique((h) => [...h, blocs]);
    setFutur((f) => f.slice(1));
    setBlocs(suivant);
    setModifie(true);
  }

  const blocSel = blocs.find((b) => b.id === selection) ?? null;
  const nbProduits = blocs.filter((b) => b.type === "produits").length;

  function inserer(bloc: Bloc, index: number) {
    const dejaPresent = blocs.some((b) => b.id === bloc.id);
    if (!dejaPresent && blocs.length >= MAX_BLOCS) {
      setMessage({
        type: "erreur",
        texte: `Limite atteinte : ${MAX_BLOCS} blocs maximum. Supprimez un bloc avant d'en ajouter un autre, sinon l'enregistrement sera refusé.`,
      });
      return;
    }
    const copie = blocs.filter((b) => b.id !== bloc.id);
    copie.splice(Math.max(0, Math.min(index, copie.length)), 0, bloc);
    appliquer(copie);
    setSelection(bloc.id);
  }

  function ajouter(type: TypeBloc) {
    if (type === "produits") {
      const existant = blocs.find((b) => b.type === "produits");
      if (existant) {
        setSelection(existant.id);
        setMessage({
          type: "ok",
          texte: "La grille produits est déjà dans la page : elle est sélectionnée, vous pouvez la déplacer avec sa poignée.",
        });
        return;
      }
    }
    inserer(blocParDefaut(type), blocs.length);
  }

  function deplacer(id: string, delta: number) {
    const i = blocs.findIndex((b) => b.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= blocs.length) return;
    const copie = [...blocs];
    [copie[i], copie[j]] = [copie[j], copie[i]];
    appliquer(copie);
  }

  function modifier(id: string, champ: keyof Bloc, valeur: string) {
    setBlocs((bs) => bs.map((b) => (b.id === id ? { ...b, [champ]: valeur } : b)));
    setModifie(true);
    setMessage(null);
  }

  function supprimer(id: string) {
    appliquer(blocs.filter((b) => b.id !== id));
    if (selection === id) setSelection(null);
  }

  function dupliquer(bloc: Bloc) {
    if (bloc.type === "produits") {
      setMessage({ type: "ok", texte: "Une seule grille produits par vitrine : déplacez-la plutôt que de la dupliquer." });
      return;
    }
    inserer({ ...bloc, id: Math.random().toString(36).slice(2, 10) }, blocs.findIndex((b) => b.id === bloc.id) + 1);
  }

  function appliquerDesign(design: Design) {
    if (modifie && !window.confirm(`Appliquer le design « ${design.nom} » ? Votre composition actuelle sera remplacée (annulable avec le bouton Annuler).`)) return;
    appliquer(design.blocs(nomBoutique));
    setCouleur(design.couleur);
    setThemeNom(design.theme);
    setSelection(null);
    setResumeAssistant(null);
    setMessage({ type: "ok", texte: `Design « ${design.nom} » appliqué à l'aperçu. Personnalisez les textes et photos, puis Enregistrer pour publier.` });
  }

  function genererAvecAssistant() {
    if (descriptionAssistant.trim().length < 15) {
      setMessage({ type: "erreur", texte: "Décrivez votre boutique en quelques phrases (produits, matières, ambiance) pour générer une composition." });
      return;
    }
    if (modifie && !window.confirm("Générer une nouvelle composition ? Votre composition actuelle sera remplacée (annulable avec le bouton Annuler).")) return;
    const compo = genererDepuisDescription(descriptionAssistant, nomBoutique);
    appliquer(compo.blocs);
    setCouleur(compo.couleur);
    setThemeNom(compo.design.theme);
    setSelection(null);
    setResumeAssistant(compo.resume);
    setMessage({ type: "ok", texte: `Composition générée à partir de votre description (design « ${compo.design.nom} »). Rien n'est publié : relisez, modifiez, puis Enregistrer.` });
  }

  async function televerserImageBloc(blocId: string, fichier: File | undefined) {
    if (!fichier) return;
    try {
      modifier(blocId, "imageUrl", await compresserImage(fichier));
    } catch (e) {
      setMessage({ type: "erreur", texte: e instanceof Error ? e.message : "Image illisible." });
    }
  }

  function enregistrer() {
    if (blocs.length > MAX_BLOCS) {
      setMessage({
        type: "erreur",
        texte: `Composition non enregistrée : ${blocs.length} blocs, ${MAX_BLOCS} maximum. Supprimez ${blocs.length - MAX_BLOCS} bloc(s), puis enregistrez à nouveau.`,
      });
      return;
    }
    const imageInvalide = blocs.find((b) => !imageValide(b.imageUrl));
    if (imageInvalide) {
      setSelection(imageInvalide.id);
      setMessage({
        type: "erreur",
        texte: `Composition non enregistrée : l'image du bloc « ${nomType(imageInvalide.type)} » est invalide ou trop lourde (fichier JPEG/PNG/WebP ou URL https://…).`,
      });
      return;
    }
    demarrer(async () => {
      const r = await enregistrerBlocs(blocs, { nom: themeNom, couleur });
      if (!r.erreur) setModifie(false);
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
      if (data.nouveau === "produits") {
        const existant = blocs.find((b) => b.type === "produits");
        if (existant) inserer(existant, index);
        else inserer(blocParDefaut("produits"), index);
      } else if (data.nouveau) inserer(blocParDefaut(data.nouveau as TypeBloc), index);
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
      <input
        ref={fichierPhotoRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="d-none"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          if (blocPhotoRef.current) televerserImageBloc(blocPhotoRef.current, e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="badge text-bg-primary">Mode building</span>
        <span className="text-body-secondary small">
          Glissez les blocs dans la page, cliquez dessus pour les modifier, puis enregistrez.
        </span>
        <div className="btn-group btn-group-sm" role="group" aria-label="Aperçu appareil">
          <button type="button" className={`btn ${appareil === "bureau" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setAppareil("bureau")}><IconeBureau taille={16} /> Bureau</button>
          <button type="button" className={`btn ${appareil === "mobile" ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => setAppareil("mobile")}><IconeMobile taille={16} /> Mobile</button>
        </div>
        <div className="btn-group btn-group-sm" role="group" aria-label="Historique">
          <button type="button" className="btn btn-outline-secondary" onClick={annuler} disabled={!historique.length} title="Annuler"><IconeAnnuler taille={16} /></button>
          <button type="button" className="btn btn-outline-secondary" onClick={refaire} disabled={!futur.length} title="Refaire"><IconeRefaire taille={16} /></button>
        </div>
        {modifie && <span className="badge text-bg-warning">Modifications non enregistrées</span>}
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

      {/* Designs préfaits + assistant de composition */}
      <section className="card shadow-sm rounded-4 mb-3" aria-label="Designs préfaits">
        <div className="card-body">
          <h2 className="h5 fw-bold mb-1">Designs préfaits</h2>
          <p className="text-body-secondary small mb-3">
            Un clic applique une composition complète (blocs, thème et couleur) à
            l&apos;aperçu. Rien n&apos;est publié avant votre enregistrement, et
            tout reste modifiable bloc par bloc.
          </p>
          <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
            {DESIGNS.map((d) => (
              <div className="col" key={d.id}>
                <button
                  type="button"
                  className="card h-100 w-100 text-start p-0 overflow-hidden vignette-design bg-body"
                  onClick={() => appliquerDesign(d)}
                  title={`Appliquer le design ${d.nom}`}
                >
                  <MiniatureDesign couleur={d.couleur} />
                  <span className="card-body p-2">
                    <span className="fw-semibold d-block small">{d.nom}</span>
                    <small className="text-body-secondary">{d.description}</small>
                  </span>
                </button>
              </div>
            ))}
          </div>
          <hr className="my-4" />
          <h3 className="h6 fw-bold mb-1">Assistant de composition</h3>
          <p className="text-body-secondary small mb-2">
            Décrivez votre boutique : l&apos;assistant choisit un design adapté à
            votre secteur et prépare vos textes à partir de vos propres phrases.
            Il ne publie rien tout seul.
          </p>
          <label className="form-label" htmlFor="description-assistant">Décrivez votre boutique</label>
          <textarea
            id="description-assistant"
            className="form-control mb-2"
            rows={3}
            value={descriptionAssistant}
            onChange={(e) => setDescriptionAssistant(e.target.value)}
            placeholder="Ex. : Je fabrique des savons naturels à la lavande, en petites séries, avec des ingrédients bio et un esprit artisanal et familial…"
          />
          <button type="button" className="btn btn-primary" onClick={genererAvecAssistant}>
            Générer ma vitrine
          </button>
          {resumeAssistant && (
            <div className="alert alert-info mt-3 mb-0" role="status">
              <strong>Ce qui a été généré :</strong>
              <ul className="mb-0 mt-1">
                {resumeAssistant.map((ligne) => (
                  <li key={ligne}>{ligne}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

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
                  <MiniatureBloc type={c.type} />
                  <span>
                    <span className="fw-semibold d-block">{c.nom}</span>
                    <small className="text-body-secondary">{c.description}</small>
                  </span>
                </button>
              ))}
            </div>
            <div className="card-footer small text-body-secondary">
              Astuce : glissez un bloc entre deux sections pour le placer exactement où vous voulez.
              <span className={`d-block mt-1 fw-semibold ${blocs.length >= MAX_BLOCS ? "text-danger" : ""}`}>
                {blocs.length} / {MAX_BLOCS} blocs
                {blocs.length >= MAX_BLOCS ? " — limite atteinte, supprimez un bloc pour en ajouter un autre." : ""}
              </span>
            </div>
          </div>

          {/* Options du bloc sélectionné (principe Odoo) */}
          {blocSel && (
            <div className="card mt-3 border-primary" ref={optionsRef}>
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
                {blocSel.type !== "produits" && (
                  <>
                    <label className="form-label" htmlFor="bloc-image-fichier">
                      Photo du bloc{blocSel.type !== "banniere" && blocSel.type !== "image" ? " (optionnelle)" : ""}
                    </label>
                    <input
                      id="bloc-image-fichier"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="form-control mb-1"
                      onChange={(e) => {
                        televerserImageBloc(blocSel.id, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                    <div className="form-text mb-2">Téléversée depuis votre appareil, compressée automatiquement.</div>
                    {blocSel.imageUrl && (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={blocSel.imageUrl} alt="Aperçu de l'image du bloc" className="img-fluid rounded-3 mb-2" style={{ maxHeight: "8rem", width: "100%", objectFit: "cover" }} />
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm mb-2"
                          onClick={() => modifier(blocSel.id, "imageUrl", "")}
                        >
                          Retirer la photo
                        </button>
                      </>
                    )}
                    <label className="form-label" htmlFor="bloc-image">…ou URL de l&apos;image (https://…)</label>
                    <input
                      id="bloc-image"
                      className="form-control mb-3"
                      value={blocSel.imageUrl.startsWith("data:") ? "" : blocSel.imageUrl}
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
                <div className="mb-3">
                  <div className="form-label">Alignement</div>
                  <div className="btn-group w-100" role="group" aria-label="Alignement">
                    {([["gauche", <IconeAlignGauche key="g" taille={16} />], ["centre", <IconeAlignCentre key="c" taille={16} />], ["droite", <IconeAlignDroite key="d" taille={16} />]] as const).map(([v, l]) => (
                      <button key={v} type="button" className={`btn btn-sm ${blocSel.alignement === v ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => modifier(blocSel.id, "alignement", v)}>{l} {v}</button>
                    ))}
                  </div>
                </div>
                <div className="mb-3">
                  <div className="form-label">Fond du bloc</div>
                  <div className="btn-group w-100" role="group" aria-label="Fond">
                    {([["clair", "Clair"], ["couleur", "Couleur"], ["sombre", "Sombre"]] as const).map(([v, l]) => (
                      <button key={v} type="button" className={`btn btn-sm ${blocSel.fond === v ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => modifier(blocSel.id, "fond", v)}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="mb-3">
                  <div className="form-label">Taille</div>
                  <div className="btn-group w-100" role="group" aria-label="Taille">
                    {([["normal", "Normal"], ["grand", "Grand"]] as const).map(([v, l]) => (
                      <button key={v} type="button" className={`btn btn-sm ${blocSel.taille === v ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => modifier(blocSel.id, "taille", v)}>{l}</button>
                    ))}
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => dupliquer(blocSel)}>
                    Dupliquer
                  </button>
                  {(blocSel.type !== "produits" || nbProduits > 1) && (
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
          <div className="border rounded-3 bg-body-tertiary p-2 mx-auto" style={{ maxWidth: appareil === "mobile" ? "24rem" : "100%", transition: "max-width .3s" }}>
            <div className="text-center text-body-secondary small py-1">
              {nomBoutique} — aperçu de votre vitrine (l&apos;en-tête de la boutique reste fixe)
            </div>
            {blocs.map((bloc, i) => (
              <div key={bloc.id}>
                <div
                  {...zoneDepot(i)}
                  className={`rounded ${survol === i ? "bg-primary text-white text-center small fw-semibold" : ""}`}
                  style={{ height: survol === i ? "1.5rem" : "0.5rem", transition: "height .15s" }}
                  aria-hidden="true"
                >{survol === i ? "Déposez ici" : ""}</div>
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
                      <IconePoignee taille={18} />
                    </span>
                    <strong className="small">{nomType(bloc.type)}</strong>
                    <span className="ms-auto d-flex gap-1">
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={(e) => { e.stopPropagation(); deplacer(bloc.id, -1); }} aria-label="Monter le bloc"><IconeMonter taille={16} /></button>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={(e) => { e.stopPropagation(); deplacer(bloc.id, 1); }} aria-label="Descendre le bloc"><IconeDescendre taille={16} /></button>
                      {(bloc.type !== "produits" || nbProduits > 1) && (
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={(e) => { e.stopPropagation(); supprimer(bloc.id); }} aria-label="Supprimer le bloc"><IconeFermer taille={15} /></button>
                      )}
                    </span>
                  </div>
                  <div className="card-body">
                    <ApercuBloc
                      bloc={bloc}
                      couleur={couleur}
                      nomBoutique={nomBoutique}
                      produits={produits}
                      onModifier={(champ, valeur) => modifier(bloc.id, champ, valeur)}
                      onPhoto={() => ouvrirSelecteurPhoto(bloc.id)}
                      onRetirerPhoto={() => modifier(bloc.id, "imageUrl", "")}
                    />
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

/** Aperçu interactif : cliquez sur un titre ou un texte pour l'écrire directement dans la page. */
function ApercuBloc({
  bloc,
  couleur,
  nomBoutique,
  produits,
  onModifier,
  onPhoto,
  onRetirerPhoto,
}: {
  bloc: Bloc;
  couleur: string;
  nomBoutique: string;
  produits: ProduitApercu[];
  onModifier: (champ: keyof Bloc, valeur: string) => void;
  onPhoto: () => void;
  onRetirerPhoto: () => void;
}) {
  const align = bloc.alignement === "gauche" ? "text-start" : bloc.alignement === "droite" ? "text-end" : "text-center";
  const fondStyle =
    bloc.fond === "couleur" ? { backgroundColor: couleur, color: "#fff" }
    : bloc.fond === "sombre" ? { backgroundColor: "#212529", color: "#fff" }
    : undefined;
  const surFond = bloc.fond !== "clair";
  const champ = (champNom: "titre" | "texte" | "boutonTexte", classe: string, placeholder: string, multiligne = false) =>
    multiligne ? (
      <textarea
        className={`${classe} form-control border-0 bg-transparent shadow-none p-0 ${align}`}
        style={{ color: "inherit", resize: "vertical" }}
        value={bloc[champNom]}
        placeholder={placeholder}
        rows={2}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onModifier(champNom, e.target.value)}
        aria-label={placeholder}
      />
    ) : (
      <input
        className={`${classe} form-control border-0 bg-transparent shadow-none p-0 ${align}`}
        style={{ color: "inherit" }}
        value={bloc[champNom]}
        placeholder={placeholder}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onModifier(champNom, e.target.value)}
        aria-label={placeholder}
      />
    );

  // Boutons photo visibles directement sur le bloc dans l'aperçu :
  // pas besoin de chercher le panneau Options pour téléverser.
  const boutonsPhoto = (variante: "clair" | "sombre" = "clair") => (
    <span className="d-inline-flex gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className={`btn btn-sm ${variante === "clair" ? "btn-light" : "btn-outline-secondary"}`}
        onClick={(e) => { e.stopPropagation(); onPhoto(); }}
      >
        <IconeImage taille={15} /> {bloc.imageUrl ? "Changer la photo" : "Ajouter une photo"}
      </button>
      {bloc.imageUrl && (
        <button
          type="button"
          className={`btn btn-sm ${variante === "clair" ? "btn-outline-light" : "btn-outline-danger"}`}
          onClick={(e) => { e.stopPropagation(); onRetirerPhoto(); }}
        >
          Retirer la photo
        </button>
      )}
    </span>
  );
  const imageBloc = (hauteur: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={bloc.imageUrl}
      alt={bloc.titre}
      className="img-fluid rounded w-100 mb-2"
      style={{ maxHeight: hauteur, objectFit: "cover", cursor: "pointer" }}
      title="Cliquer pour changer la photo"
      onClick={(e) => { e.stopPropagation(); onPhoto(); }}
    />
  );

  switch (bloc.type) {
    case "banniere":
      return (
        <div className={`text-white rounded ${bloc.taille === "grand" ? "p-5" : "p-4"} ${align}`} style={{ background: bloc.imageUrl ? `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)), url(${bloc.imageUrl}) center/cover` : couleur }}>
          {champ("titre", bloc.taille === "grand" ? "display-6 fw-bold text-white" : "h4 fw-bold text-white", nomBoutique)}
          {champ("texte", "text-white", "Votre slogan…", true)}
          {bloc.boutonTexte && <span className="btn btn-light btn-sm mt-2">{bloc.boutonTexte}</span>}
          <div>{boutonsPhoto("clair")}</div>
        </div>
      );
    case "produits":
      return (
        <div className={align}>
          {champ("titre", "h5 fw-bold", "Nos produits")}
          {produits.length === 0 ? (
            <p className="text-body-secondary small mb-0">Aucun produit pour l'instant : ajoutez-en dans « Mes produits », ils apparaîtront ici.</p>
          ) : (
            <div className="row row-cols-2 row-cols-md-3 g-2 text-start">
              {produits.slice(0, 6).map((pr) => (
                <div className="col" key={pr.id}>
                  <div className="card h-100">
                    {pr.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={pr.photo} alt={pr.nom} className="card-img-top" style={{ aspectRatio: "4/3", objectFit: "cover" }} />
                    ) : (
                      <div className="ratio ratio-4x3 placeholder-produit rounded-top"><span className="d-flex align-items-center justify-content-center"><IconeImage taille={30} /></span></div>
                    )}
                    <div className="card-body p-2">
                      <div className="small fw-semibold text-truncate">{pr.nom}</div>
                      <div className="small" style={{ color: couleur }}>
                        {(pr.prixCents / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                      </div>
                      {!pr.publie && <span className="badge text-bg-secondary">Brouillon — invisible pour les clients</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <small className="text-body-secondary">Aperçu réel de vos produits, avec catégories et tri sur la vitrine publique.</small>
        </div>
      );
    case "texte":
      return (
        <div className={`rounded ${bloc.taille === "grand" ? "p-4" : "p-2"} ${align}`} style={fondStyle}>
          {champ("titre", bloc.taille === "grand" ? "display-6 fw-bold" : "h5 fw-bold", "Titre…")}
          {bloc.imageUrl && imageBloc(bloc.taille === "grand" ? "16rem" : "10rem")}
          {champ("texte", surFond ? "opacity-75" : "text-body-secondary", "Écrivez directement ici…", true)}
          <div>{boutonsPhoto(surFond ? "clair" : "sombre")}</div>
        </div>
      );
    case "image":
      return (
        <div className={align}>
          {champ("titre", "h5 fw-bold", "Titre de l'image…")}
          {bloc.imageUrl ? (
            imageBloc(bloc.taille === "grand" ? "20rem" : "12rem")
          ) : (
            <button
              type="button"
              className="ratio ratio-21x9 bg-body-secondary rounded border-0 w-100"
              onClick={(e) => { e.stopPropagation(); onPhoto(); }}
              title="Cliquer pour téléverser une photo"
            >
              <span className="d-flex flex-column align-items-center justify-content-center gap-2 text-body-secondary">
                <IconeImage taille={36} />
                <span className="fw-semibold">Cliquez ici pour ajouter une photo</span>
                <small>ou collez une URL dans les options du bloc</small>
              </span>
            </button>
          )}
          <div>{boutonsPhoto("sombre")}</div>
        </div>
      );
    case "avantages": {
      const points = bloc.texte.split("|").map((x) => x.trim()).filter(Boolean).slice(0, 3);
      return (
        <div className={`rounded ${bloc.taille === "grand" ? "p-4" : "p-2"} ${align}`} style={fondStyle}>
          {champ("titre", "h5 fw-bold", "Pourquoi nous choisir")}
          {bloc.imageUrl && imageBloc(bloc.taille === "grand" ? "14rem" : "9rem")}
          <div className="row mt-2">
            {(points.length ? points : ["Fait main", "Livraison soignée", "Retours faciles"]).map((pt) => (
              <div className="col-4" key={pt}><span style={{ color: surFond ? "#fff" : couleur }}><IconeCoche taille={16} /></span> <strong className="small">{pt}</strong></div>
            ))}
          </div>
          <small className={surFond ? "opacity-75" : "text-body-secondary"}>Modifiez les 3 points dans les options (séparés par | ).</small>
          <div>{boutonsPhoto(surFond ? "clair" : "sombre")}</div>
        </div>
      );
    }
    case "appel":
      return (
        <div
          className={`rounded p-3 text-white ${align}`}
          style={bloc.imageUrl
            ? { background: `linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.5)), url(${bloc.imageUrl}) center/cover` }
            : (fondStyle ?? { backgroundColor: couleur, color: "#fff" })}
        >
          {champ("titre", "fw-bold text-white", "Votre appel à l'action…")}
          {champ("texte", "small text-white opacity-75", "Précision…")}
          {bloc.boutonTexte && <span className="btn btn-light btn-sm mt-1">{bloc.boutonTexte}</span>}
          <div>{boutonsPhoto("clair")}</div>
        </div>
      );
    case "contact":
      return (
        <div className={`border rounded overflow-hidden ${align}`} style={fondStyle}>
          {bloc.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bloc.imageUrl}
              alt={bloc.titre}
              className="img-fluid w-100"
              style={{ maxHeight: bloc.taille === "grand" ? "14rem" : "9rem", objectFit: "cover", cursor: "pointer" }}
              title="Cliquer pour changer la photo"
              onClick={(e) => { e.stopPropagation(); onPhoto(); }}
            />
          )}
          <div className="p-3">
            {champ("titre", "h5 fw-bold", "Une question ?")}
            {champ("texte", surFond ? "opacity-75" : "text-body-secondary", "Écrivez-nous…")}
            <div>{boutonsPhoto(surFond ? "clair" : "sombre")}</div>
          </div>
        </div>
      );
  }
}

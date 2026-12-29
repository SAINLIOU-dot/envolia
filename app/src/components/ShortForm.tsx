"use client";

import { useActionState, useRef, useState } from "react";
import { actionPublierShort } from "@/lib/actions-shorts";
import { MAX_VIDEO_OCTETS } from "@/lib/shorts";
import type { EtatFormulaire } from "@/lib/actions";

/**
 * Formulaire de publication d'un short : URL https mp4/webm OU upload
 * fichier (3 Mo max, mp4/webm) converti en data URL, comme les images.
 * Limite honnête affichée : stockage en base au MVP, pas de transcodage —
 * filmez en vertical 9:16, court (30 à 60 secondes).
 */
export default function ShortForm({
  produits,
}: {
  produits: { id: string; nom: string; publie: boolean }[];
}) {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(
    actionPublierShort,
    {},
  );
  const [videoUrl, setVideoUrl] = useState("");
  const [nomFichier, setNomFichier] = useState("");
  const [erreurFichier, setErreurFichier] = useState("");
  const champUrl = useRef<HTMLInputElement>(null);

  async function choisirFichier(fichier: File | undefined) {
    setErreurFichier("");
    if (!fichier) return;
    if (!["video/mp4", "video/webm"].includes(fichier.type)) {
      setErreurFichier("Format refusé : choisissez un fichier MP4 ou WebM.");
      return;
    }
    if (fichier.size > MAX_VIDEO_OCTETS) {
      setErreurFichier(
        `Fichier trop lourd (${(fichier.size / 1024 / 1024).toFixed(1)} Mo) : 3 Mo maximum. Raccourcissez la vidéo ou collez une URL https.`,
      );
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const lecteur = new FileReader();
      lecteur.onload = () => resolve(String(lecteur.result));
      lecteur.onerror = () => reject(new Error("lecture"));
      lecteur.readAsDataURL(fichier);
    }).catch(() => "");
    if (!dataUrl) {
      setErreurFichier("Impossible de lire ce fichier, réessayez.");
      return;
    }
    setVideoUrl(dataUrl);
    setNomFichier(fichier.name);
    if (champUrl.current) champUrl.current.value = "";
  }

  return (
    <form action={action}>
      {etat.erreur && (
        <div className="alert alert-danger" role="alert">{etat.erreur}</div>
      )}
      {erreurFichier && (
        <div className="alert alert-danger" role="alert">{erreurFichier}</div>
      )}
      <div className="mb-3">
        <label className="form-label" htmlFor="short-titre">Titre</label>
        <input id="short-titre" name="titre" className="form-control" required minLength={3} maxLength={80} placeholder="Ex. : Notre savon artisanal en 30 secondes" />
      </div>
      <div className="mb-3">
        <label className="form-label" htmlFor="short-description">Description (optionnel)</label>
        <textarea id="short-description" name="description" className="form-control" rows={2} maxLength={280} placeholder="Ce que le client doit retenir, en une ou deux phrases." />
      </div>
      <div className="mb-3">
        <label className="form-label" htmlFor="short-fichier">Vidéo verticale (MP4 ou WebM, 3 Mo maximum)</label>
        <input
          id="short-fichier"
          type="file"
          accept="video/mp4,video/webm"
          className="form-control"
          onChange={(e) => void choisirFichier(e.target.files?.[0])}
        />
        <div className="form-text">
          {nomFichier
            ? `Fichier prêt : ${nomFichier}. `
            : ""}
          Format vertical 9:16 conseillé, 30 à 60 secondes. Au MVP, la vidéo
          téléversée est stockée telle quelle (pas de transcodage) : gardez-la
          légère, ou collez ci-dessous l&apos;URL https d&apos;une vidéo déjà
          hébergée.
        </div>
      </div>
      <div className="mb-3">
        <label className="form-label" htmlFor="short-url">… ou URL https de la vidéo (.mp4 / .webm)</label>
        <input
          id="short-url"
          ref={champUrl}
          type="url"
          className="form-control"
          placeholder="https://…/ma-video.mp4"
          onChange={(e) => { setVideoUrl(e.target.value); setNomFichier(""); }}
        />
      </div>
      <input type="hidden" name="videoUrl" value={videoUrl} />
      <div className="mb-3">
        <label className="form-label" htmlFor="short-produit">Produit lié (optionnel, bouton d&apos;achat sur le short)</label>
        <div className="form-text mb-1">Le bouton d&apos;achat n&apos;apparaît que si le produit lié est publié.</div>
        <select id="short-produit" name="produitId" className="form-select" defaultValue="">
          <option value="">Aucun produit lié</option>
          {produits.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}{p.publie ? "" : " (brouillon)"}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn btn-primary" disabled={enCours || !videoUrl}>
        {enCours ? "Publication…" : "Publier mon short"}
      </button>
      {!videoUrl && (
        <span className="text-body-secondary small ms-2">Choisissez d&apos;abord une vidéo.</span>
      )}
    </form>
  );
}

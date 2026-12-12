"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { liensPartage } from "@/lib/partage";

/**
 * Partage d'un lien (boutique ou produit) : copie, boutons réseaux
 * (URL officielles, rien n'est posté automatiquement) et QR code généré
 * localement dans le navigateur — aucune API externe, donc aucune fuite
 * de données. Le QR est téléchargeable en PNG pour marchés et affiches.
 */
export default function Partager({
  url,
  texte,
  image,
  avecQr = false,
  nomFichierQr = "qr-envolia.png",
}: {
  url: string;
  texte: string;
  image?: string | null;
  avecQr?: boolean;
  nomFichierQr?: string;
}) {
  const [copie, setCopie] = useState(false);
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    if (!avecQr) return;
    let annule = false;
    QRCode.toDataURL(url, { width: 512, margin: 2 })
      .then((dataUrl) => {
        if (!annule) setQr(dataUrl);
      })
      .catch(() => {
        if (!annule) setQr("");
      });
    return () => {
      annule = true;
    };
  }, [avecQr, url]);

  async function copier() {
    try {
      await navigator.clipboard.writeText(url);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setCopie(false);
    }
  }

  return (
    <div>
      <div className="input-group mb-2">
        <input
          type="text"
          className="form-control"
          value={url}
          readOnly
          aria-label="Lien à partager"
          onFocus={(e) => e.target.select()}
        />
        <button type="button" className="btn btn-primary" onClick={copier}>
          {copie ? "Copié !" : "Copier le lien"}
        </button>
      </div>
      <div className="d-flex flex-wrap gap-2">
        {liensPartage({ url, texte, image }).map((lien) => (
          <a
            key={lien.reseau}
            href={lien.href}
            target={lien.reseau === "email" ? undefined : "_blank"}
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline-primary"
          >
            {lien.libelle}
          </a>
        ))}
      </div>
      {avecQr && qr && (
        <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
          {/* QR généré localement (data URL), jamais via un service externe. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qr}
            alt="QR code de la boutique"
            width={128}
            height={128}
            className="border rounded bg-white p-1"
          />
          <div>
            <p className="small text-body-secondary mb-2" style={{ maxWidth: "22rem" }}>
              Imprimez ce QR code pour vos marchés, votre atelier ou vos colis :
              vos clients arrivent directement sur votre vitrine.
            </p>
            <a href={qr} download={nomFichierQr} className="btn btn-sm btn-outline-primary">
              Télécharger le QR code (PNG)
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

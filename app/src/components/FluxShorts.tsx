"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { actionBasculerLikeShort, actionCompterVueShort } from "@/lib/actions-shorts";
import { formatPrix } from "@/lib/catalogue";
import { IconeBoutique, IconeCoeur, IconeOeil, IconeSon, IconeSonCoupe } from "@/components/Icones";

export type ShortAffiche = {
  id: string;
  titre: string;
  description: string | null;
  videoUrl: string;
  vues: number;
  likes: number;
  aime: boolean;
  shop: { nom: string; slug: string };
  produit: { id: string; nom: string; prixCents: number; stock: number } | null;
};

/**
 * Flux Shorts plein écran, façon Reels/Shorts : défilement vertical avec
 * scroll-snap, lecture auto muette de la vidéo visible (IntersectionObserver),
 * pause hors écran, son au choix, like, boutique et produit lié en 1 clic.
 */
export default function FluxShorts({
  shorts,
  connecte,
}: {
  shorts: ShortAffiche[];
  connecte: boolean;
}) {
  const [son, setSon] = useState(false);
  const videos = useRef(new Map<string, HTMLVideoElement>());
  const vuesComptees = useRef(new Set<string>());

  useEffect(() => {
    const observateur = new IntersectionObserver(
      (entrees) => {
        for (const entree of entrees) {
          const id = (entree.target as HTMLElement).dataset.shortId ?? "";
          const video = videos.current.get(id);
          if (!video) continue;
          if (entree.intersectionRatio >= 0.6) {
            void video.play().catch(() => {});
            if (!vuesComptees.current.has(id)) {
              vuesComptees.current.add(id);
              void actionCompterVueShort(id).catch(() => {});
            }
          } else {
            video.pause();
          }
        }
      },
      { threshold: [0, 0.6, 1] },
    );
    document.querySelectorAll("[data-short-carte]").forEach((el) => observateur.observe(el));
    return () => observateur.disconnect();
  }, [shorts.length]);

  return (
    <div className="flux-shorts">
      {shorts.map((s) => (
        <section key={s.id} className="carte-short" data-short-carte data-short-id={s.id} aria-label={s.titre}>
          <video
            ref={(el) => {
              if (el) videos.current.set(s.id, el);
              else videos.current.delete(s.id);
            }}
            src={s.videoUrl}
            className="video-short"
            loop
            muted={!son}
            playsInline
            preload="metadata"
            onClick={(e) => {
              const v = e.currentTarget;
              if (v.paused) void v.play().catch(() => {});
              else v.pause();
            }}
          />
          <div className="short-infos">
            <Link href={`/boutique/${s.shop.slug}`} className="short-boutique">
              <IconeBoutique taille={16} /> {s.shop.nom}
            </Link>
            <h2 className="h6 fw-bold mb-1">{s.titre}</h2>
            {s.description && <p className="small mb-2">{s.description}</p>}
            {s.produit && (
              <Link
                href={`/boutique/${s.shop.slug}/produit/${s.produit.id}`}
                className="btn btn-primary btn-sm rounded-pill"
              >
                {s.produit.nom} · {formatPrix(s.produit.prixCents)}
                {s.produit.stock <= 0 ? " · Épuisé" : " · Voir et acheter"}
              </Link>
            )}
          </div>
          <div className="short-actions">
            <button
              type="button"
              className="btn btn-dark rounded-circle p-2 lh-1"
              aria-label={son ? "Couper le son" : "Activer le son"}
              aria-pressed={son}
              onClick={() => setSon((v) => !v)}
            >
              {son ? <IconeSon taille={20} /> : <IconeSonCoupe taille={20} />}
            </button>
            {connecte ? (
              <form action={actionBasculerLikeShort.bind(null, s.id)}>
                <button
                  type="submit"
                  className={`btn rounded-circle p-2 lh-1 ${s.aime ? "btn-danger" : "btn-dark"}`}
                  aria-pressed={s.aime}
                  aria-label={s.aime ? "Retirer mon like" : "Aimer ce short"}
                >
                  <IconeCoeur taille={20} rempli={s.aime} />
                </button>
              </form>
            ) : (
              <Link href="/connexion" className="btn btn-dark rounded-circle p-2 lh-1" aria-label="Se connecter pour aimer">
                <IconeCoeur taille={20} />
              </Link>
            )}
            <span className="short-compteur" title="Likes">
              <IconeCoeur taille={14} /> {s.likes}
            </span>
            <span className="short-compteur" title="Vues">
              <IconeOeil taille={14} /> {s.vues}
            </span>
          </div>
        </section>
      ))}
    </div>
  );
}

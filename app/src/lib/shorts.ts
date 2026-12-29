import { prisma } from "./prisma";

/**
 * Shorts vendeurs : courtes vidéos verticales publicitaires, façon
 * Instagram Reels / YouTube Shorts. MVP gratuit, sans stockage externe :
 * vidéo par URL https (mp4/webm) ou upload en data URL bornée en base,
 * comme les images. Limite honnête : 3 Mo de fichier, formats mp4/webm.
 * Migration future vers un stockage objet quand le budget le permettra.
 */

export const MAX_VIDEO_OCTETS = 3 * 1024 * 1024; // 3 Mo (limite Vercel 4,5 Mo en data URL)
// 8 Mo en base64 ≈ 10,7 millions de caractères + préfixe data URL.
export const MAX_VIDEO_CHARS = 4_200_000;

const DATA_VIDEO_RE = /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/;

/** Vidéo acceptée : URL https se terminant en .mp4/.webm, ou data URL bornée. */
export function videoValide(valeur: string): boolean {
  const v = valeur.trim();
  if (v.startsWith("data:")) return v.length <= MAX_VIDEO_CHARS && DATA_VIDEO_RE.test(v);
  if (v.length > 2000) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && /\.(mp4|webm)$/i.test(u.pathname);
  } catch {
    return false;
  }
}

export const MESSAGE_VIDEO_INVALIDE =
  "Vidéo invalide : collez une URL https://… se terminant en .mp4 ou .webm, ou téléversez un fichier MP4/WebM de 3 Mo maximum.";

export type DonneesShort = {
  titre: string;
  description: string | null;
  videoUrl: string;
  produitId: string | null;
};

/** Validation pure des champs d'un short ; retourne l'erreur ou les données. */
export function validerShort(brut: {
  titre: string;
  description: string;
  videoUrl: string;
  produitId: string;
}): { succes: true; donnees: DonneesShort } | { succes: false; erreur: string } {
  const titre = brut.titre.trim();
  if (titre.length < 3 || titre.length > 80)
    return { succes: false, erreur: "Le titre doit faire entre 3 et 80 caractères." };
  const description = brut.description.trim().slice(0, 280) || null;
  const videoUrl = brut.videoUrl.trim();
  if (!videoValide(videoUrl)) return { succes: false, erreur: MESSAGE_VIDEO_INVALIDE };
  return {
    succes: true,
    donnees: { titre, description, videoUrl, produitId: brut.produitId.trim() || null },
  };
}

/**
 * Tri du flux : score simple et transparent — récence d'abord, les likes
 * et vues départagent à âge proche (score = likes*10 + vues, décroissant
 * à l'intérieur d'une même journée). Fonction pure, testée.
 */
export function trierShorts<T extends { createdAt: Date; vues: number; likes: number }>(
  shorts: T[],
): T[] {
  const jour = (d: Date) => Math.floor(d.getTime() / 86_400_000);
  return [...shorts].sort((a, b) => {
    if (jour(a.createdAt) !== jour(b.createdAt)) return b.createdAt.getTime() - a.createdAt.getTime();
    return b.likes * 10 + b.vues - (a.likes * 10 + a.vues);
  });
}

/** Flux public : shorts récents, boutique et produit lié publiés seulement. */
export async function fluxShorts(limite = 50) {
  const shorts = await prisma.short.findMany({
    include: {
      shop: { select: { nom: true, slug: true } },
      produit: { select: { id: true, nom: true, prixCents: true, publie: true, stock: true, shopId: true } },
      _count: { select: { likes: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limite,
  });
  return trierShorts(
    shorts.map((s) => ({
      ...s,
      likes: s._count.likes,
      produit: s.produit?.publie && s.produit.shopId === s.shopId ? s.produit : null,
    })),
  );
}

export function shortsDeLaBoutique(shopId: string) {
  return prisma.short.findMany({
    where: { shopId },
    include: {
      produit: { select: { id: true, nom: true, publie: true } },
      _count: { select: { likes: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

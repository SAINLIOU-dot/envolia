import { prisma } from "./prisma";

/**
 * Catalogue vendeur — isolation multi-tenant stricte :
 * TOUTES les fonctions vendeur prennent le shopId de la boutique du vendeur
 * connecté (résolu côté serveur depuis la session, jamais depuis le client)
 * et filtrent dessus. Un produit d'une autre boutique est introuvable,
 * donc ni lisible en édition, ni modifiable, ni supprimable.
 */

export type DonneesProduit = {
  nom: string;
  description: string | null;
  prixCents: number;
  stock: number;
  categorie: string | null;
  photos: string[];
  publie: boolean;
};

export function listerProduitsVendeur(shopId: string) {
  return prisma.product.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
  });
}

/** Produit du vendeur uniquement ; null si autre boutique ou inexistant. */
export function obtenirProduitVendeur(shopId: string, produitId: string) {
  return prisma.product.findFirst({ where: { id: produitId, shopId } });
}

export function creerProduit(shopId: string, data: DonneesProduit) {
  return prisma.product.create({ data: { ...data, shopId } });
}

/** Retourne le produit modifié, ou null si ce n'est pas le sien. */
export async function modifierProduit(
  shopId: string,
  produitId: string,
  data: DonneesProduit,
) {
  const { count } = await prisma.product.updateMany({
    where: { id: produitId, shopId },
    data,
  });
  if (count === 0) return null;
  return obtenirProduitVendeur(shopId, produitId);
}

/** Retourne true si supprimé, false si ce n'est pas le sien. */
export async function supprimerProduit(shopId: string, produitId: string) {
  const { count } = await prisma.product.deleteMany({
    where: { id: produitId, shopId },
  });
  return count > 0;
}

/* ---------- Lecture publique ---------- */

export function boutiqueParSlug(slug: string) {
  return prisma.shop.findUnique({ where: { slug } });
}

export function produitsPubliesBoutique(
  shopId: string,
  options: { categorie?: string; tri?: string } = {},
) {
  return prisma.product.findMany({
    where: {
      shopId,
      publie: true,
      ...(options.categorie ? { categorie: options.categorie } : {}),
    },
    orderBy:
      options.tri === "prix-croissant"
        ? { prixCents: "asc" }
        : options.tri === "prix-decroissant"
          ? { prixCents: "desc" }
          : { createdAt: "desc" },
  });
}

export async function categoriesBoutique(shopId: string): Promise<string[]> {
  const lignes = await prisma.product.findMany({
    where: { shopId, publie: true, categorie: { not: null } },
    select: { categorie: true },
    distinct: ["categorie"],
    orderBy: { categorie: "asc" },
  });
  return lignes.map((l) => l.categorie!).filter(Boolean);
}

/** Fiche publique : produit publié de cette boutique uniquement. */
export function produitPublic(slug: string, produitId: string) {
  return prisma.product.findFirst({
    where: { id: produitId, publie: true, shop: { slug } },
    include: { shop: true },
  });
}

/** Cartes marketplace : produits publiés de toutes les boutiques. */
export function produitsMarketplace(recherche?: string) {
  const q = recherche?.trim();
  return prisma.product.findMany({
    where: {
      publie: true,
      ...(q
        ? {
            OR: [
              { nom: { contains: q, mode: "insensitive" as const } },
              { categorie: { contains: q, mode: "insensitive" as const } },
              { shop: { nom: { contains: q, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    },
    include: { shop: { select: { nom: true, slug: true, siret: true, siretVerifie: true } } },
    orderBy: { createdAt: "desc" },
    take: 48,
  });
}

export const THEMES = [
  { id: "classique", nom: "Classique", description: "Cartes nettes, fond clair." },
  { id: "epure", nom: "Épuré", description: "Beaucoup d'espace, bordures discrètes." },
  { id: "chaleureux", nom: "Chaleureux", description: "Fond crème, cartes ombrées." },
] as const;

export type ThemeBoutique = { nom: string; couleur: string; ordreProduits?: string };

export function lireTheme(theme: unknown): ThemeBoutique {
  const t = (theme ?? {}) as Partial<ThemeBoutique>;
  return {
    nom: THEMES.some((x) => x.id === t.nom) ? t.nom! : "classique",
    couleur: /^#[0-9a-fA-F]{6}$/.test(t.couleur ?? "") ? t.couleur! : "#2f6fed",
    ordreProduits: t.ordreProduits ?? "recent",
  };
}

export function formatPrix(prixCents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(prixCents / 100);
}

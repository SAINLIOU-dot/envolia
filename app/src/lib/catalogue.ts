import { prisma } from "./prisma";

/**
 * Catalogue vendeur — isolation multi-tenant stricte :
 * TOUTES les fonctions vendeur prennent le shopId de la boutique du vendeur
 * connecté (résolu côté serveur depuis la session, jamais depuis le client)
 * et filtrent dessus. Un produit d'une autre boutique est introuvable,
 * donc ni lisible en édition, ni modifiable, ni supprimable.
 */

export type DonneesVariante = {
  id?: string;
  nom: string;
  /** Différentiel par rapport au prix du produit, en centimes (signé). */
  prixDiffCents: number;
  stock: number;
};

export type DonneesProduit = {
  nom: string;
  description: string | null;
  prixCents: number;
  stock: number;
  categorie: string | null;
  photos: string[];
  publie: boolean;
  typeVariante?: string | null;
  personnalisable?: boolean;
  libellePersonnalisation?: string | null;
  variantes?: DonneesVariante[];
};

/**
 * Stock produit cohérent : dès qu'il y a des variantes, Product.stock est
 * la somme des stocks de variantes (miroir d'affichage) ; le stock qui
 * fait foi à la commande est celui de la variante.
 */
function stockCoherent(data: DonneesProduit): number {
  const variantes = data.variantes ?? [];
  return variantes.length > 0
    ? variantes.reduce((somme, v) => somme + v.stock, 0)
    : data.stock;
}

function champsProduit(data: DonneesProduit) {
  const { variantes: _variantes, ...champs } = data;
  return {
    ...champs,
    typeVariante: data.typeVariante ?? null,
    personnalisable: data.personnalisable ?? false,
    libellePersonnalisation: data.libellePersonnalisation ?? null,
    stock: stockCoherent(data),
  };
}

export function listerProduitsVendeur(shopId: string) {
  return prisma.product.findMany({
    where: { shopId },
    include: { variants: true },
    orderBy: { createdAt: "desc" },
  });
}

/** Produit du vendeur uniquement ; null si autre boutique ou inexistant. */
export function obtenirProduitVendeur(shopId: string, produitId: string) {
  return prisma.product.findFirst({
    where: { id: produitId, shopId },
    include: { variants: true },
  });
}

export function creerProduit(shopId: string, data: DonneesProduit) {
  return prisma.product.create({
    data: {
      ...champsProduit(data),
      shopId,
      variants: {
        create: (data.variantes ?? []).map((v) => ({
          nom: v.nom,
          prixDiffCents: v.prixDiffCents,
          prixCents: data.prixCents + v.prixDiffCents,
          stock: v.stock,
        })),
      },
    },
    include: { variants: true },
  });
}

/**
 * Retourne le produit modifié, ou null si ce n'est pas le sien.
 * Variantes synchronisées par id : existantes mises à jour (les paniers
 * en cours restent valides), nouvelles créées, retirées supprimées
 * (l'historique de commande garde le nom figé, variantId passe à null).
 */
export async function modifierProduit(
  shopId: string,
  produitId: string,
  data: DonneesProduit,
) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.product.updateMany({
      where: { id: produitId, shopId },
      data: champsProduit(data),
    });
    if (count === 0) return null;
    const existantes = await tx.productVariant.findMany({
      where: { productId: produitId },
      select: { id: true },
    });
    const idsGardes = new Set<string>();
    for (const v of data.variantes ?? []) {
      const champs = {
        nom: v.nom,
        prixDiffCents: v.prixDiffCents,
        prixCents: data.prixCents + v.prixDiffCents,
        stock: v.stock,
      };
      if (v.id && existantes.some((e) => e.id === v.id)) {
        await tx.productVariant.update({ where: { id: v.id }, data: champs });
        idsGardes.add(v.id);
      } else {
        const creee = await tx.productVariant.create({
          data: { ...champs, productId: produitId },
        });
        idsGardes.add(creee.id);
      }
    }
    await tx.productVariant.deleteMany({
      where: { productId: produitId, id: { notIn: [...idsGardes] } },
    });
    return tx.product.findFirst({
      where: { id: produitId, shopId },
      include: { variants: true },
    });
  });
}

/** Retourne true si supprimé, false si ce n'est pas le sien. */
export async function supprimerProduit(shopId: string, produitId: string) {
  // L'historique des commandes et les avis sont conservés (nom/prix figés,
  // lien produit mis à NULL) ; les favoris du produit disparaissent.
  return prisma.$transaction(async (tx) => {
    const produit = await tx.product.findFirst({
      where: { id: produitId, shopId },
      select: { id: true },
    });
    if (!produit) return false;
    await tx.favorite.deleteMany({ where: { productId: produitId } });
    await tx.review.updateMany({
      where: { productId: produitId },
      data: { productId: null },
    });
    await tx.orderItem.updateMany({
      where: { productId: produitId },
      data: { productId: null },
    });
    await tx.product.delete({ where: { id: produitId } });
    return true;
  });
}

/* ---------- Lecture publique ---------- */

export function boutiqueParSlug(slug: string) {
  return prisma.shop.findUnique({
    where: { slug },
    include: { owner: { select: { role: true } } },
  });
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
    include: { variants: { select: { id: true } } },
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
    include: { shop: true, variants: true },
  });
}

/** Catégories réellement présentes dans le flux marketplace (pastilles). */
export async function categoriesMarketplace(): Promise<string[]> {
  const lignes = await prisma.product.findMany({
    where: { publie: true, categorie: { not: null } },
    select: { categorie: true },
    distinct: ["categorie"],
    orderBy: { categorie: "asc" },
    take: 24,
  });
  return lignes.map((l) => l.categorie!).filter(Boolean);
}

/** Cartes marketplace : produits publiés de toutes les boutiques. */
export function produitsMarketplace(recherche?: string, categorie?: string) {
  const q = recherche?.trim();
  const cat = categorie?.trim();
  return prisma.product.findMany({
    where: {
      publie: true,
      ...(cat ? { categorie: cat } : {}),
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
    include: {
      shop: { select: { nom: true, slug: true, siret: true, siretVerifie: true } },
      variants: { select: { id: true } },
    },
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

import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { urlSite } from "@/lib/seo";

// Lit la base à chaque requête : jamais au build (base absente en CI).
export const dynamic = "force-dynamic";

/**
 * Sitemap public : accueil, pages légales, vitrines et produits publiés.
 * Les pages privées (dashboard, panier, commandes…) n'y figurent pas.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = urlSite();
  const statiques: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/inscription`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/shorts`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/aide`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/vitrine-envolia`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/tarifs`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/tremplin`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/mentions-legales`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/cgv`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/confidentialite`, changeFrequency: "yearly", priority: 0.3 },
  ];
  try {
    const [boutiques, produits] = await Promise.all([
      prisma.shop.findMany({
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 5000,
      }),
      prisma.product.findMany({
        where: { publie: true },
        select: { id: true, updatedAt: true, shop: { select: { slug: true } } },
        orderBy: { updatedAt: "desc" },
        take: 10000,
      }),
    ]);
    return [
      ...statiques,
      ...boutiques.map((b) => ({
        url: `${base}/boutique/${b.slug}`,
        lastModified: b.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...produits.map((p) => ({
        url: `${base}/boutique/${p.shop.slug}/produit/${p.id}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    // Base non joignable : au moins les pages statiques.
    return statiques;
  }
}

import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { LignePanier } from "./commandes";

/**
 * Panier par boutique (choix Sprint 3, aligné Stripe Connect : un paiement
 * = un vendeur). Conservé dans un cookie httpOnly ne contenant que des
 * identifiants et quantités — les prix sont toujours relus en base côté
 * serveur. Ajouter un produit d'une autre boutique remplace le panier
 * (signalé à l'utilisateur).
 */
export type Panier = { shopId: string; lignes: LignePanier[] };

const COOKIE = "envolia_panier";

export async function lirePanier(): Promise<Panier | null> {
  const brut = (await cookies()).get(COOKIE)?.value;
  if (!brut) return null;
  try {
    const p = JSON.parse(brut) as Panier;
    if (!p.shopId || !Array.isArray(p.lignes) || p.lignes.length === 0) return null;
    return p;
  } catch {
    return null;
  }
}

export async function ecrirePanier(panier: Panier | null) {
  const jar = await cookies();
  if (!panier || panier.lignes.length === 0) {
    jar.delete(COOKIE);
    return;
  }
  jar.set(COOKIE, JSON.stringify(panier), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** Panier détaillé : produits relus en base, totaux calculés serveur. */
export async function panierDetaille() {
  const panier = await lirePanier();
  if (!panier) return null;
  const shop = await prisma.shop.findUnique({ where: { id: panier.shopId } });
  if (!shop) return null;
  const produits = await prisma.product.findMany({
    where: { id: { in: panier.lignes.map((l) => l.produitId) }, shopId: shop.id },
  });
  const parId = new Map(produits.map((p) => [p.id, p]));
  const lignes = panier.lignes
    .filter((l) => parId.has(l.produitId))
    .map((l) => {
      const produit = parId.get(l.produitId)!;
      return {
        produit,
        quantite: l.quantite,
        sousTotalCents: produit.prixCents * l.quantite,
        disponible: produit.publie && produit.stock >= l.quantite,
      };
    });
  return {
    shop,
    lignes,
    totalCents: lignes.reduce((s, l) => s + l.sousTotalCents, 0),
    nombreArticles: lignes.reduce((s, l) => s + l.quantite, 0),
  };
}

export async function nombreArticlesPanier(): Promise<number> {
  const panier = await lirePanier();
  return panier?.lignes.reduce((s, l) => s + l.quantite, 0) ?? 0;
}

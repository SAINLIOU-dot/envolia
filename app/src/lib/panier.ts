import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { LignePanier } from "./commandes";
import { calculerTotaux, erreurPromo } from "./tarification";

/**
 * Panier par boutique (choix Sprint 3, aligné Stripe Connect : un paiement
 * = un vendeur). Conservé dans un cookie httpOnly ne contenant que des
 * identifiants et quantités — les prix sont toujours relus en base côté
 * serveur. Ajouter un produit d'une autre boutique remplace le panier
 * (signalé à l'utilisateur).
 */
export type Panier = {
  shopId: string;
  lignes: LignePanier[];
  /** Code promo appliqué (un seul), validé côté serveur à chaque lecture. */
  codePromo?: string;
};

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
    include: { variants: true },
  });
  const parId = new Map(produits.map((p) => [p.id, p]));
  // Demande agrégée par variante/produit pour la disponibilité affichée.
  const demande = new Map<string, number>();
  for (const l of panier.lignes) {
    const cle = l.varianteId ?? l.produitId;
    demande.set(cle, (demande.get(cle) ?? 0) + l.quantite);
  }
  const lignes = panier.lignes
    .filter((l) => parId.has(l.produitId))
    .map((l) => {
      const produit = parId.get(l.produitId)!;
      const variante =
        produit.variants.find((v) => v.id === l.varianteId) ?? null;
      const prixUnitaireCents = produit.prixCents + (variante?.prixDiffCents ?? 0);
      const stockDispo = variante ? variante.stock : produit.stock;
      const cle = l.varianteId ?? l.produitId;
      return {
        produit,
        variante,
        personnalisation: l.personnalisation ?? null,
        quantite: l.quantite,
        prixUnitaireCents,
        stockDispo,
        sousTotalCents: prixUnitaireCents * l.quantite,
        disponible:
          produit.publie &&
          (produit.variants.length === 0 || variante !== null) &&
          stockDispo >= (demande.get(cle) ?? l.quantite),
      };
    });
  const sousTotalCents = lignes.reduce((s, l) => s + l.sousTotalCents, 0);
  // Code promo relu et revalidé en base : s'il est devenu invalide
  // (expiré, désactivé, quota), la remise tombe et l'erreur s'affiche.
  let promo = null;
  let promoErreur: string | null = null;
  if (panier.codePromo) {
    promo = await prisma.promoCode.findFirst({
      where: { shopId: shop.id, code: panier.codePromo },
    });
    promoErreur = erreurPromo(promo);
    if (promoErreur) promo = null;
  }
  const totaux = calculerTotaux({ sousTotalCents, reglages: shop, promo });
  return {
    shop,
    lignes,
    codePromo: panier.codePromo ?? null,
    promoErreur,
    ...totaux,
    nombreArticles: lignes.reduce((s, l) => s + l.quantite, 0),
  };
}

export async function nombreArticlesPanier(): Promise<number> {
  const panier = await lirePanier();
  return panier?.lignes.reduce((s, l) => s + l.quantite, 0) ?? 0;
}

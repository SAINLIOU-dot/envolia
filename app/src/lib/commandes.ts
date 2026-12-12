import { prisma } from "./prisma";

/**
 * Commandes — Sprint 3.
 * Règles : totaux et commission calculés côté serveur depuis les prix en
 * base (jamais depuis le client), montants en centimes, stock décrémenté
 * de façon transactionnelle à la confirmation du paiement, confirmation
 * idempotente (webhook rejoué = aucun double effet).
 * Panier par boutique : une commande = une boutique (aligné Stripe Connect,
 * un transfert par vendeur). La source (marketplace/domaine) est tracée.
 */

export type LignePanier = { produitId: string; quantite: number };

/**
 * Taux de commission Envolia, en pourcentage (ex. 10 = 10 %).
 * NON DÉCIDÉ par le porteur : lu depuis COMMISSION_PCT, 0 par défaut.
 * Aucun taux n'est codé en dur.
 */
export function tauxCommissionPct(env: NodeJS.ProcessEnv = process.env): number {
  const brut = env.COMMISSION_PCT?.trim();
  if (!brut) return 0;
  const pct = Number(brut.replace(",", "."));
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return 0;
  return pct;
}

export function calculerCommission(totalCents: number, pct: number): number {
  if (pct <= 0) return 0;
  return Math.round((totalCents * pct) / 100);
}

export class ErreurCommande extends Error {}

/** Produits du panier relus en base : publiés, de cette boutique, stock OK. */
export async function verifierPanier(shopId: string, lignes: LignePanier[]) {
  if (lignes.length === 0) throw new ErreurCommande("Votre panier est vide.");
  const produits = await prisma.product.findMany({
    where: { id: { in: lignes.map((l) => l.produitId) }, shopId, publie: true },
  });
  const parId = new Map(produits.map((p) => [p.id, p]));
  let totalCents = 0;
  const details = lignes.map((l) => {
    const p = parId.get(l.produitId);
    if (!p) throw new ErreurCommande("Un produit du panier n'est plus disponible.");
    if (!Number.isInteger(l.quantite) || l.quantite < 1)
      throw new ErreurCommande("Quantité invalide.");
    if (p.stock < l.quantite)
      throw new ErreurCommande(`Stock insuffisant pour « ${p.nom} » (${p.stock} restant(s)).`);
    totalCents += p.prixCents * l.quantite;
    return { produit: p, quantite: l.quantite };
  });
  return { details, totalCents };
}

function numeroCommande(): string {
  return `ENV-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;
}

/**
 * Crée une commande « en_attente » (prix figés, commission calculée serveur).
 * Le stock n'est décrémenté qu'à la confirmation du paiement.
 */
export async function creerCommande(params: {
  clientId: string;
  shopId: string;
  lignes: LignePanier[];
  source?: "MARKETPLACE" | "DOMAINE";
  modePaiement: "simulation" | "stripe";
  commissionPct?: number;
}) {
  const { details, totalCents } = await verifierPanier(params.shopId, params.lignes);
  const pct = params.commissionPct ?? tauxCommissionPct();
  return prisma.order.create({
    data: {
      numero: numeroCommande(),
      clientId: params.clientId,
      shopId: params.shopId,
      totalCents,
      commissionCents: calculerCommission(totalCents, pct),
      statut: "en_attente",
      source: params.source ?? "MARKETPLACE",
      modePaiement: params.modePaiement,
      items: {
        create: details.map((d) => ({
          productId: d.produit.id,
          nom: d.produit.nom,
          prixCents: d.produit.prixCents,
          quantite: d.quantite,
        })),
      },
    },
    include: { items: true, shop: true },
  });
}

/**
 * Confirme le paiement : statut -> payee (ou payee_simulee) et décrément de
 * stock, en une transaction. IDEMPOTENT : si la commande est déjà payée/
 * expédiée/livrée, ne fait rien et la retourne telle quelle.
 */
export async function confirmerCommande(
  orderId: string,
  options: { stripePaymentId?: string; simulee?: boolean } = {},
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new ErreurCommande("Commande introuvable.");
    if (["payee", "payee_simulee", "expediee", "livree"].includes(order.statut)) {
      return order; // déjà confirmée : aucun double décrément
    }
    if (order.statut !== "en_attente") {
      throw new ErreurCommande(`Commande ${order.statut} : confirmation impossible.`);
    }
    for (const item of order.items) {
      const { count } = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantite } },
        data: { stock: { decrement: item.quantite } },
      });
      if (count === 0) {
        throw new ErreurCommande(`Stock insuffisant pour « ${item.nom} ».`);
      }
    }
    return tx.order.update({
      where: { id: order.id },
      data: {
        statut: options.simulee ? "payee_simulee" : "payee",
        stripePaymentId: options.stripePaymentId ?? order.stripePaymentId,
      },
      include: { items: true },
    });
  });
}

/** Paiement échoué/expiré : annule une commande encore en attente. Idempotent. */
export async function annulerCommandeEnAttente(orderId: string, statut = "annulee") {
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, statut: "en_attente" },
    data: { statut },
  });
  return count > 0;
}

/** Checkout simulé (sans clés Stripe) : commande créée et payée-simulée. */
export async function commandeSimulee(params: {
  clientId: string;
  shopId: string;
  lignes: LignePanier[];
  source?: "MARKETPLACE" | "DOMAINE";
  commissionPct?: number;
}) {
  const order = await creerCommande({ ...params, modePaiement: "simulation" });
  return confirmerCommande(order.id, { simulee: true });
}

/* ---------- Lecture isolée ---------- */

export function listerCommandesClient(clientId: string) {
  return prisma.order.findMany({
    where: { clientId },
    include: { items: true, shop: { select: { nom: true, slug: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export function listerCommandesVendeur(shopId: string) {
  return prisma.order.findMany({
    where: { shopId },
    include: { items: true, client: { select: { email: true, prenom: true, nom: true } } },
    orderBy: { createdAt: "desc" },
  });
}

/** Le vendeur fait avancer SA commande : payee -> expediee -> livree. */
export async function changerStatutVendeur(
  shopId: string,
  orderId: string,
  nouveau: "expediee" | "livree",
) {
  const depuis = nouveau === "expediee" ? ["payee", "payee_simulee"] : ["expediee"];
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, shopId, statut: { in: depuis } },
    data: { statut: nouveau },
  });
  return count > 0;
}

/* ---------- Webhook Stripe idempotent ---------- */

export type EvenementStripeMinimal = {
  id: string;
  type: string;
  data: { object: Record<string, unknown> };
};

/**
 * Traite un événement Stripe une seule fois : l'id est journalisé dans
 * StripeEvent ; un rejeu est ignoré. Retourne "traite" ou "doublon".
 */
export async function traiterEvenementStripe(
  event: EvenementStripeMinimal,
): Promise<"traite" | "doublon"> {
  try {
    await prisma.stripeEvent.create({ data: { id: event.id, type: event.type } });
  } catch {
    return "doublon"; // déjà journalisé
  }
  const objet = event.data.object;
  const metadata = (objet.metadata ?? {}) as Record<string, string>;
  const orderId = metadata.orderId;
  if (orderId) {
    if (event.type === "checkout.session.completed") {
      await confirmerCommande(orderId, {
        stripePaymentId:
          typeof objet.payment_intent === "string" ? objet.payment_intent : undefined,
      });
    } else if (event.type === "checkout.session.expired") {
      await annulerCommandeEnAttente(orderId, "expiree");
    } else if (event.type === "payment_intent.payment_failed") {
      await annulerCommandeEnAttente(orderId, "echec_paiement");
    }
  }
  // account.updated : statut d'onboarding vendeur
  if (event.type === "account.updated" && typeof objet.id === "string") {
    const charges = objet.charges_enabled === true;
    const payouts = objet.payouts_enabled === true;
    await prisma.shop.updateMany({
      where: { stripeAccountId: objet.id },
      data: { stripeStatut: charges && payouts ? "actif" : "en_cours" },
    });
  }
  return "traite";
}

export const LIBELLES_STATUT: Record<string, string> = {
  en_attente: "En attente de paiement",
  payee: "Payée",
  payee_simulee: "Payée (simulation)",
  expediee: "Expédiée",
  livree: "Livrée",
  annulee: "Annulée",
  expiree: "Expirée",
  echec_paiement: "Échec de paiement",
};

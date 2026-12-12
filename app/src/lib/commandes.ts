import { prisma } from "./prisma";
import {
  calculerTotaux,
  erreurPromo,
  normaliserCodePromo,
} from "./tarification";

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

type ClientDb = Pick<typeof prisma, "product" | "shop" | "promoCode" | "order">;

/** Produits du panier relus en base : publiés, de cette boutique, stock OK. */
export async function verifierPanier(
  shopId: string,
  lignes: LignePanier[],
  db: ClientDb = prisma,
) {
  if (lignes.length === 0) throw new ErreurCommande("Votre panier est vide.");
  const produits = await db.product.findMany({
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
 * Crée une commande « en_attente » (prix figés, totaux calculés serveur).
 * Le stock n'est décrémenté qu'à la confirmation du paiement.
 *
 * Livraison + promo (12 déc. 2026) : frais de port de la boutique figés
 * sur la commande (franco dès le seuil, sur produits nets de remise) ;
 * code promo validé pour CETTE boutique et utilisations incrémentée dans
 * la même transaction (isolation sérialisable : le quota ne peut pas être
 * dépassé par deux commandes simultanées). Si le paiement échoue ensuite,
 * annulerCommandeEnAttente rend l'utilisation.
 * Commission : sur les produits nets de remise uniquement, jamais sur
 * les frais de port (voir tarification.ts).
 */
export async function creerCommande(params: {
  clientId: string;
  shopId: string;
  lignes: LignePanier[];
  source?: "MARKETPLACE" | "DOMAINE";
  modePaiement: "simulation" | "stripe";
  commissionPct?: number;
  codePromo?: string | null;
}) {
  const pct = params.commissionPct ?? tauxCommissionPct();
  const code = params.codePromo ? normaliserCodePromo(params.codePromo) : null;
  return prisma.$transaction(
    async (tx) => {
      const shop = await tx.shop.findUnique({ where: { id: params.shopId } });
      if (!shop) throw new ErreurCommande("Boutique introuvable.");
      const { details, totalCents: sousTotalCents } = await verifierPanier(
        params.shopId,
        params.lignes,
        tx,
      );
      let promo = null;
      if (code) {
        promo = await tx.promoCode.findFirst({
          where: { shopId: params.shopId, code },
        });
        const erreur = erreurPromo(promo);
        if (erreur) throw new ErreurCommande(erreur);
      }
      const totaux = calculerTotaux({ sousTotalCents, reglages: shop, promo });
      if (promo) {
        await tx.promoCode.update({
          where: { id: promo.id },
          data: { utilisations: { increment: 1 } },
        });
      }
      return tx.order.create({
        data: {
          numero: numeroCommande(),
          clientId: params.clientId,
          shopId: params.shopId,
          totalCents: totaux.totalCents,
          fraisPortCents: totaux.fraisPortCents,
          codePromo: promo ? promo.code : null,
          remiseCents: totaux.remiseCents,
          commissionCents: calculerCommission(totaux.produitsNetsCents, pct),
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
    },
    { isolationLevel: "Serializable" },
  );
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

/**
 * Paiement échoué/expiré : annule une commande encore en attente et rend
 * l'utilisation du code promo éventuel. Idempotent (une seule transition).
 */
export async function annulerCommandeEnAttente(orderId: string, statut = "annulee") {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: { shopId: true, codePromo: true, statut: true },
    });
    if (!order || order.statut !== "en_attente") return false;
    const { count } = await tx.order.updateMany({
      where: { id: orderId, statut: "en_attente" },
      data: { statut },
    });
    if (count === 0) return false;
    if (order.codePromo) {
      await tx.promoCode.updateMany({
        where: { shopId: order.shopId, code: order.codePromo, utilisations: { gt: 0 } },
        data: { utilisations: { decrement: 1 } },
      });
    }
    return true;
  });
}

/** Checkout simulé (sans clés Stripe) : commande créée et payée-simulée. */
export async function commandeSimulee(params: {
  clientId: string;
  shopId: string;
  lignes: LignePanier[];
  source?: "MARKETPLACE" | "DOMAINE";
  commissionPct?: number;
  codePromo?: string | null;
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

/**
 * Le vendeur expédie SA commande avec suivi (payée -> expédiée), ou met à
 * jour le suivi d'une commande déjà expédiée. Isolation par shopId.
 */
export async function expedierAvecSuivi(
  shopId: string,
  orderId: string,
  suivi: { numeroSuivi: string; transporteur: string },
) {
  const { count } = await prisma.order.updateMany({
    where: {
      id: orderId,
      shopId,
      statut: { in: ["payee", "payee_simulee", "expediee"] },
    },
    data: {
      statut: "expediee",
      numeroSuivi: suivi.numeroSuivi || null,
      transporteur: suivi.transporteur || null,
    },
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

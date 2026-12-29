import { prisma } from "./prisma";

/**
 * Interactions client (Sprint 4) : plus vendues, appréciations, favoris,
 * messagerie client-vendeur.
 * Isolation : les identifiants (userId, shopId) viennent toujours de la
 * session ou d'une résolution serveur, jamais du client. Une conversation
 * n'est accessible qu'à son client et au vendeur propriétaire de la boutique.
 */

export class ErreurInteraction extends Error {}

/* ---------- Les plus vendues ---------- */

/**
 * Classement marketplace par quantités réellement vendues (OrderItem des
 * commandes payées/expédiées/livrées). Produits publiés uniquement.
 * Retourne [] si aucune vente : l'accueil affiche un état vide honnête.
 */
export async function produitsPlusVendus(limite = 8) {
  const agregats = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: {
      order: { statut: { in: ["payee", "payee_simulee", "expediee", "livree"] } },
      product: { publie: true, stock: { gt: 0 } },
    },
    _sum: { quantite: true },
    orderBy: { _sum: { quantite: "desc" } },
    take: limite,
  });
  if (agregats.length === 0) return [];
  const produits = await prisma.product.findMany({
    where: { id: { in: agregats.map((a) => a.productId).filter((id): id is string => id !== null) }, publie: true, stock: { gt: 0 } },
    include: { shop: { select: { nom: true, slug: true, siret: true, siretVerifie: true } }, variants: { select: { id: true } } },
  });
  const parId = new Map(produits.map((p) => [p.id, p]));
  return agregats
    .map((a) => {
      const produit = a.productId ? parId.get(a.productId) : undefined;
      return produit ? { produit, quantiteVendue: a._sum.quantite ?? 0 } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

/* ---------- Appréciations ---------- */

export function avisBoutique(shopId: string, limite = 20) {
  return prisma.review.findMany({
    where: { shopId },
    include: {
      author: { select: { prenom: true, nom: true, role: true } },
      product: { select: { id: true, nom: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limite,
  });
}

export function avisProduit(productId: string, limite = 20) {
  return prisma.review.findMany({
    where: { productId },
    include: { author: { select: { prenom: true, nom: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: limite,
  });
}

/** Note moyenne réelle ; null si aucun avis (jamais de note fictive). */
export async function noteMoyenneBoutique(shopId: string) {
  const r = await prisma.review.aggregate({
    where: { shopId },
    _avg: { note: true },
    _count: { _all: true },
  });
  return { moyenne: r._avg.note, nombre: r._count._all };
}

export async function noteMoyenneProduit(productId: string) {
  const r = await prisma.review.aggregate({
    where: { productId },
    _avg: { note: true },
    _count: { _all: true },
  });
  return { moyenne: r._avg.note, nombre: r._count._all };
}

/**
 * Dépose (ou met à jour) l'avis d'un client sur un produit publié.
 * Refusé si l'auteur est le vendeur propriétaire de la boutique.
 * Un seul avis par auteur et par produit (index unique + upsert manuel).
 */
export async function deposerAvis(params: {
  authorId: string;
  productId: string;
  note: number;
  commentaire: string;
}) {
  if (!Number.isInteger(params.note) || params.note < 1 || params.note > 5) {
    throw new ErreurInteraction("La note doit être entre 1 et 5.");
  }
  const produit = await prisma.product.findFirst({
    where: { id: params.productId, publie: true },
    include: { shop: { select: { id: true, ownerId: true, slug: true } } },
  });
  if (!produit) throw new ErreurInteraction("Produit introuvable.");
  if (produit.shop.ownerId === params.authorId) {
    throw new ErreurInteraction("Vous ne pouvez pas noter votre propre boutique.");
  }
  const commentaire = params.commentaire.trim().slice(0, 1000) || null;
  const existant = await prisma.review.findFirst({
    where: { authorId: params.authorId, productId: params.productId },
  });
  const avis = existant
    ? await prisma.review.update({
        where: { id: existant.id },
        data: { note: params.note, commentaire },
      })
    : await prisma.review.create({
        data: {
          shopId: produit.shopId,
          productId: produit.id,
          authorId: params.authorId,
          note: params.note,
          commentaire,
        },
      });
  return { avis, slug: produit.shop.slug };
}

/* ---------- Favoris ---------- */

/** Bascule favori pour LE client de la session ; produit publié uniquement. */
export async function basculerFavori(userId: string, productId: string) {
  const produit = await prisma.product.findFirst({
    where: { id: productId, publie: true },
    select: { id: true },
  });
  if (!produit) throw new ErreurInteraction("Produit introuvable.");
  const existant = await prisma.favorite.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (existant) {
    await prisma.favorite.delete({
      where: { userId_productId: { userId, productId } },
    });
    return { favori: false };
  }
  await prisma.favorite.create({ data: { userId, productId } });
  return { favori: true };
}

/** Ensemble des productId favoris du client (pour l'état des cœurs). */
export async function favorisIds(userId: string | undefined): Promise<Set<string>> {
  if (!userId) return new Set();
  const lignes = await prisma.favorite.findMany({
    where: { userId },
    select: { productId: true },
  });
  return new Set(lignes.map((l) => l.productId));
}

export async function listerFavoris(userId: string) {
  const favoris = await prisma.favorite.findMany({
    where: { userId, product: { publie: true } },
    include: {
      product: { include: { shop: { select: { nom: true, slug: true, siret: true, siretVerifie: true } }, variants: { select: { id: true } } } },
    },
  });
  // En stock d'abord, épuisés en fin de grille (badge Épuisé sur la carte).
  return favoris.sort((a, b) => Number(b.product.stock > 0) - Number(a.product.stock > 0));
}

/* ---------- Messagerie client-vendeur ---------- */

/**
 * Ouvre (ou retrouve) la conversation entre un client et une boutique.
 * Refusé si le client est le vendeur propriétaire de la boutique.
 */
export async function ouvrirConversation(clientId: string, slug: string) {
  const shop = await prisma.shop.findUnique({ where: { slug } });
  if (!shop) throw new ErreurInteraction("Boutique introuvable.");
  if (shop.ownerId === clientId) {
    throw new ErreurInteraction("C'est votre propre boutique.");
  }
  return prisma.conversation.upsert({
    where: { shopId_clientId: { shopId: shop.id, clientId } },
    update: {},
    create: { shopId: shop.id, clientId },
    include: { shop: { select: { nom: true, slug: true } } },
  });
}

/**
 * Conversation accessible uniquement par son client ou par le vendeur
 * propriétaire de la boutique ; null sinon (404 côté page).
 */
export async function conversationAccessible(userId: string, conversationId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      shop: {
        select: {
          id: true, nom: true, slug: true, ownerId: true,
          owner: { select: { prenom: true, nom: true, role: true } },
        },
      },
      client: { select: { id: true, prenom: true, nom: true, email: true, role: true } },
      messages: {
        include: { auteur: { select: { id: true, prenom: true, nom: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!conversation) return null;
  const estClient = conversation.clientId === userId;
  const estVendeur = conversation.shop.ownerId === userId;
  if (!estClient && !estVendeur) return null;
  return { conversation, estClient, estVendeur };
}

/** Envoie un message si l'auteur participe à la conversation. */
export async function envoyerMessage(
  userId: string,
  conversationId: string,
  texteBrut: string,
) {
  const texte = texteBrut.trim().slice(0, 2000);
  if (!texte) throw new ErreurInteraction("Le message est vide.");
  const acces = await conversationAccessible(userId, conversationId);
  if (!acces) throw new ErreurInteraction("Conversation introuvable.");
  const message = await prisma.message.create({
    data: { conversationId, auteurId: userId, texte },
  });
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
  return message;
}

/** Marque comme lus les messages reçus par cet utilisateur dans le fil. */
export async function marquerMessagesLus(userId: string, conversationId: string) {
  const acces = await conversationAccessible(userId, conversationId);
  if (!acces) return 0;
  const { count } = await prisma.message.updateMany({
    where: { conversationId, auteurId: { not: userId }, lu: false },
    data: { lu: true },
  });
  return count;
}

export function conversationsClient(clientId: string) {
  return prisma.conversation.findMany({
    where: { clientId },
    include: {
      shop: { select: { nom: true, slug: true, owner: { select: { role: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { messages: { where: { lu: false, auteurId: { not: clientId } } } } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export function conversationsVendeur(shopId: string, vendeurId: string) {
  return prisma.conversation.findMany({
    where: { shopId },
    include: {
      client: { select: { prenom: true, nom: true, email: true, role: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { messages: { where: { lu: false, auteurId: { not: vendeurId } } } } },
    },
    orderBy: { updatedAt: "desc" },
  });
}

import { prisma } from "./prisma";

/**
 * Statistiques vendeur (Sprint 4), calculées côté serveur depuis les
 * commandes réelles de LA boutique du vendeur connecté (shopId de session).
 * CA = commandes payées/expédiées/livrées uniquement (jamais les annulées
 * ni les en attente), produits nets de remise et hors frais de port
 * (totalCents - fraisPortCents), comme la base de commission.
 * Montants en centimes entiers.
 */

export const STATUTS_PAYES = ["payee", "payee_simulee", "expediee", "livree"];

export async function statistiquesVendeur(shopId: string) {
  const ilY30Jours = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [total, recent, nbCommandes, publies, brouillons, commandesRecentes] =
    await Promise.all([
      prisma.order.aggregate({
        where: { shopId, statut: { in: STATUTS_PAYES } },
        _sum: { totalCents: true, fraisPortCents: true },
        _count: { _all: true },
      }),
      prisma.order.aggregate({
        where: { shopId, statut: { in: STATUTS_PAYES }, createdAt: { gte: ilY30Jours } },
        _sum: { totalCents: true, fraisPortCents: true },
        _count: { _all: true },
      }),
      prisma.order.count({ where: { shopId } }),
      prisma.product.count({ where: { shopId, publie: true } }),
      prisma.product.count({ where: { shopId, publie: false } }),
      prisma.order.findMany({
        where: { shopId },
        include: { client: { select: { prenom: true, nom: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

  const caTotalCents =
    (total._sum.totalCents ?? 0) - (total._sum.fraisPortCents ?? 0);
  const nbPayees = total._count._all;
  return {
    caTotalCents,
    ca30JoursCents:
      (recent._sum.totalCents ?? 0) - (recent._sum.fraisPortCents ?? 0),
    nbCommandesPayees: nbPayees,
    nbCommandes30Jours: recent._count._all,
    nbCommandes,
    panierMoyenCents: nbPayees > 0 ? Math.round(caTotalCents / nbPayees) : 0,
    produitsPublies: publies,
    produitsBrouillons: brouillons,
    commandesRecentes,
  };
}

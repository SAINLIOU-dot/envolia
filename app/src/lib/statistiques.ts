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

/**
 * Indicateurs du simulateur de financement (lecture seule) : CA net
 * produits hors port sur 30/90/180 jours, régularité mensuelle,
 * ancienneté depuis la première vente payée, note moyenne réelle.
 * Les commandes « payee_simulee » sont incluses comme dans les autres
 * statistiques tant que Stripe n'est pas branché — l'écran de
 * financement l'affiche clairement.
 */
export async function indicateursFinancement(shopId: string) {
  const maintenant = Date.now();
  const jour = 24 * 60 * 60 * 1000;
  const depuis = (jours: number) => new Date(maintenant - jours * jour);
  const caDepuis = async (jours: number) => {
    const agg = await prisma.order.aggregate({
      where: {
        shopId,
        statut: { in: STATUTS_PAYES },
        createdAt: { gte: depuis(jours) },
      },
      _sum: { totalCents: true, fraisPortCents: true },
    });
    return (agg._sum.totalCents ?? 0) - (agg._sum.fraisPortCents ?? 0);
  };
  const [ca30, ca90, ca180, nbCommandesPayees, premiere, recentes, avis] =
    await Promise.all([
      caDepuis(30),
      caDepuis(90),
      caDepuis(180),
      prisma.order.count({
        where: { shopId, statut: { in: STATUTS_PAYES } },
      }),
      prisma.order.findFirst({
        where: { shopId, statut: { in: STATUTS_PAYES } },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      }),
      prisma.order.findMany({
        where: {
          shopId,
          statut: { in: STATUTS_PAYES },
          createdAt: { gte: depuis(183) },
        },
        select: { createdAt: true },
      }),
      prisma.review.aggregate({
        where: { shopId },
        _avg: { note: true },
        _count: { _all: true },
      }),
    ]);
  const moisAvecVentes = new Set(
    recentes.map(
      (c) => `${c.createdAt.getFullYear()}-${c.createdAt.getMonth()}`,
    ),
  ).size;
  const moisActivite = premiere
    ? Math.max(
        0,
        Math.floor((maintenant - premiere.createdAt.getTime()) / (30.44 * jour)),
      )
    : 0;
  return {
    ca30JoursCents: ca30,
    ca90JoursCents: ca90,
    ca180JoursCents: ca180,
    nbCommandesPayees,
    moisActivite,
    moisAvecVentes: Math.min(6, moisAvecVentes),
    noteMoyenne: avis._avg.note,
    nbAvis: avis._count._all,
  };
}

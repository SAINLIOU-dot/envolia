import { prisma } from "./prisma";
import { STATUTS_PAYES } from "./statistiques";

/**
 * Administration plateforme (rôle ADMIN uniquement).
 * Chaque fonction reçoit le rôle relu en base par l'appelant et refuse
 * tout non-admin : la page et les actions ne sont pas la seule barrière.
 * Aucune donnée sensible affichée : pas de mots de passe, e-mails
 * partiellement masqués. Actions journalisées en console (updatedAt
 * fait foi en base).
 */

export function estAdmin(role: string | null | undefined): boolean {
  return role === "ADMIN";
}

function exigerAdmin(role: string | null | undefined) {
  if (!estAdmin(role)) {
    throw new Error("Accès réservé aux administrateurs Envolia.");
  }
}

/** marie.dupont@exemple.fr -> ma***@exemple.fr */
export function masquerEmail(email: string): string {
  const [local, domaine] = email.split("@");
  if (!domaine) return "***";
  return `${local.slice(0, 2)}***@${domaine}`;
}

export async function vuePlateforme(role: string | null | undefined) {
  exigerAdmin(role);
  const [
    nbUtilisateurs,
    nbVendeurs,
    nbBoutiques,
    produitsPublies,
    nbCommandes,
    caParMode,
    sortiesEnAttente,
    domainesEnAttente,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: { in: ["SELLER", "INCUBATED_SELLER"] } } }),
    prisma.shop.count(),
    prisma.product.count({ where: { publie: true } }),
    prisma.order.count(),
    prisma.order.groupBy({
      by: ["modePaiement"],
      where: { statut: { in: STATUTS_PAYES } },
      _sum: { totalCents: true, fraisPortCents: true, commissionCents: true },
      _count: { _all: true },
    }),
    prisma.exitRequest.count({ where: { status: { in: ["DEMANDEE", "EN_COURS"] } } }),
    prisma.domain.count({ where: { statut: { not: "actif" } } }),
  ]);
  // CA plateforme hors frais de port, simulation distinguée du réel Stripe.
  const ca = (mode: string) => {
    const ligne = caParMode.find((l) => l.modePaiement === mode);
    return {
      caCents:
        (ligne?._sum.totalCents ?? 0) - (ligne?._sum.fraisPortCents ?? 0),
      commissionCents: ligne?._sum.commissionCents ?? 0,
      nbCommandes: ligne?._count._all ?? 0,
    };
  };
  return {
    nbUtilisateurs,
    nbVendeurs,
    nbBoutiques,
    produitsPublies,
    nbCommandes,
    reel: ca("stripe"),
    simulation: ca("simulation"),
    sortiesEnAttente,
    domainesEnAttente,
  };
}

export async function listerBoutiquesAdmin(role: string | null | undefined) {
  exigerAdmin(role);
  const boutiques = await prisma.shop.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      nom: true,
      slug: true,
      siret: true,
      siretVerifie: true,
      stripeStatut: true,
      createdAt: true,
      owner: { select: { email: true, role: true } },
      _count: { select: { products: true, orders: true, domains: true } },
    },
  });
  const caParBoutique = await prisma.order.groupBy({
    by: ["shopId"],
    where: { statut: { in: STATUTS_PAYES } },
    _sum: { totalCents: true, fraisPortCents: true },
  });
  const ca = new Map(
    caParBoutique.map((l) => [
      l.shopId,
      (l._sum.totalCents ?? 0) - (l._sum.fraisPortCents ?? 0),
    ]),
  );
  return boutiques.map((b) => ({
    ...b,
    owner: { ...b.owner, email: masquerEmail(b.owner.email) },
    caCents: ca.get(b.id) ?? 0,
  }));
}

export async function listerDemandesSortieAdmin(
  role: string | null | undefined,
) {
  exigerAdmin(role);
  const demandes = await prisma.exitRequest.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      shop: {
        select: {
          nom: true,
          slug: true,
          owner: { select: { email: true } },
        },
      },
    },
  });
  return demandes.map((d) => ({
    ...d,
    shop: {
      ...d.shop,
      owner: { email: masquerEmail(d.shop.owner.email) },
    },
  }));
}

const STATUTS_SORTIE = ["DEMANDEE", "EN_COURS", "TERMINEE", "ANNULEE"] as const;

export async function changerStatutSortieAdmin(
  role: string | null | undefined,
  demandeId: string,
  statut: string,
) {
  exigerAdmin(role);
  if (!(STATUTS_SORTIE as readonly string[]).includes(statut)) {
    throw new Error("Statut de sortie inconnu.");
  }
  const demande = await prisma.exitRequest.update({
    where: { id: demandeId },
    data: { status: statut as (typeof STATUTS_SORTIE)[number] },
  });
  console.info(
    `[admin] demande de sortie ${demandeId} -> ${statut} (boutique ${demande.shopId})`,
  );
  return demande;
}

export async function listerDomainesAdmin(role: string | null | undefined) {
  exigerAdmin(role);
  return prisma.domain.findMany({
    orderBy: { createdAt: "asc" },
    include: { shop: { select: { nom: true, slug: true } } },
  });
}

/**
 * Active un domaine vendeur (étape manuelle après branchement DNS +
 * Vercel) : statut « actif » et vérifié, le middleware sert alors la
 * vitrine sur ce domaine. Réversible via desactiverDomaineAdmin.
 */
export async function activerDomaineAdmin(
  role: string | null | undefined,
  domaineId: string,
) {
  exigerAdmin(role);
  const domaine = await prisma.domain.update({
    where: { id: domaineId },
    data: { statut: "actif", verifie: true },
  });
  console.info(`[admin] domaine ${domaine.hostname} activé`);
  return domaine;
}

export async function desactiverDomaineAdmin(
  role: string | null | undefined,
  domaineId: string,
) {
  exigerAdmin(role);
  const domaine = await prisma.domain.update({
    where: { id: domaineId },
    data: { statut: "en_attente", verifie: false },
  });
  console.info(`[admin] domaine ${domaine.hostname} désactivé`);
  return domaine;
}

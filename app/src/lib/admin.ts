import { prisma } from "./prisma";
import { STATUTS_PAYES } from "./statistiques";
import { stripeConfigure } from "./stripe";
import { tauxAffiches } from "./tarifs";

/**
 * Console d'administration plateforme (rôle ADMIN uniquement), inspirée
 * des back-offices SaaS (Stripe, Shopify, Odoo).
 * Chaque fonction reçoit le rôle relu en base par l'appelant et refuse
 * tout non-admin : la page et les actions ne sont pas la seule barrière.
 * Aucune donnée sensible affichée : pas de mots de passe/hash, pas de
 * clés, e-mails masqués par défaut (révélation explicite journalisée).
 * Chaque action sensible écrit dans AdminLog (journal d'audit).
 * Simulation et réel Stripe toujours distingués et étiquetés.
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

export const ROLES = ["CLIENT", "SELLER", "INCUBATED_SELLER", "ADMIN"] as const;
export type RoleAdmin = (typeof ROLES)[number];

export const LIBELLES_ROLE: Record<string, string> = {
  CLIENT: "Client",
  SELLER: "Vendeur",
  INCUBATED_SELLER: "Vendeur incubé",
  ADMIN: "Admin",
};

/**
 * Garde-fous de changement de rôle (logique pure, testée) :
 * - rôle cible connu ;
 * - impossible de se rétrograder soi-même (on ne touche pas à son
 *   propre rôle depuis la console) ;
 * - impossible de retirer le dernier ADMIN de la plateforme.
 * Retourne un message d'erreur en français, ou null si c'est permis.
 */
export function verifierChangementRole(params: {
  adminId: string;
  cibleId: string;
  roleActuel: string;
  nouveauRole: string;
  nbAdmins: number;
}): string | null {
  const { adminId, cibleId, roleActuel, nouveauRole, nbAdmins } = params;
  if (!(ROLES as readonly string[]).includes(nouveauRole)) {
    return "Rôle inconnu.";
  }
  if (nouveauRole === roleActuel) {
    return "Ce compte a déjà ce rôle.";
  }
  if (cibleId === adminId) {
    return "Vous ne pouvez pas modifier votre propre rôle depuis la console.";
  }
  if (roleActuel === "ADMIN" && nouveauRole !== "ADMIN" && nbAdmins <= 1) {
    return "Impossible de retirer le dernier administrateur de la plateforme.";
  }
  return null;
}

/**
 * Série quotidienne sur N jours (logique pure, testée) : compte les
 * dates fournies par jour calendaire UTC, jours sans événement à 0.
 */
export function serieQuotidienne(
  dates: Date[],
  nbJours = 30,
  maintenant = new Date(),
): { jour: string; total: number }[] {
  const cle = (d: Date) => d.toISOString().slice(0, 10);
  const comptes = new Map<string, number>();
  for (const d of dates) comptes.set(cle(d), (comptes.get(cle(d)) ?? 0) + 1);
  const serie: { jour: string; total: number }[] = [];
  for (let i = nbJours - 1; i >= 0; i--) {
    const jour = new Date(
      Date.UTC(
        maintenant.getUTCFullYear(),
        maintenant.getUTCMonth(),
        maintenant.getUTCDate() - i,
      ),
    );
    serie.push({ jour: cle(jour), total: comptes.get(cle(jour)) ?? 0 });
  }
  return serie;
}

/** Répartition en pourcentages entiers (logique pure, testée). */
export function repartition(
  lignes: { libelle: string; total: number }[],
): { libelle: string; total: number; pct: number }[] {
  const somme = lignes.reduce((n, l) => n + l.total, 0);
  return lignes.map((l) => ({
    ...l,
    pct: somme === 0 ? 0 : Math.round((l.total / somme) * 100),
  }));
}

async function journaliser(
  adminId: string | undefined,
  action: string,
  cibleType: string,
  cibleId: string,
  detail?: string,
) {
  if (!adminId) return;
  await prisma.adminLog.create({
    data: { adminId, action, cibleType, cibleId, detail: detail ?? null },
  });
}

export async function vuePlateforme(role: string | null | undefined) {
  exigerAdmin(role);
  const ilY30Jours = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [
    nbUtilisateurs,
    utilisateursParRole,
    nbVendeurs,
    nbBoutiques,
    produitsPublies,
    produitsBrouillons,
    nbCommandes,
    caParMode,
    commissionsParSource,
    sortiesEnAttente,
    domainesEnAttente,
    nbMessages,
    messagesNonLus,
    nbAvis,
    nbFavoris,
    inscriptions30j,
    commandes30j,
    commandesParSource,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.count({ where: { role: { in: ["SELLER", "INCUBATED_SELLER"] } } }),
    prisma.shop.count(),
    prisma.product.count({ where: { publie: true } }),
    prisma.product.count({ where: { publie: false } }),
    prisma.order.count(),
    prisma.order.groupBy({
      by: ["modePaiement"],
      where: { statut: { in: STATUTS_PAYES } },
      _sum: { totalCents: true, fraisPortCents: true, commissionCents: true },
      _count: { _all: true },
    }),
    // Commissions estimées par source, sur les commandes payées :
    // marketplace au taux marketplace, direct/domaine au taux direct.
    prisma.order.groupBy({
      by: ["source"],
      where: { statut: { in: STATUTS_PAYES } },
      _sum: { totalCents: true, fraisPortCents: true, commissionCents: true },
      _count: { _all: true },
    }),
    prisma.exitRequest.count({ where: { status: { in: ["DEMANDEE", "EN_COURS"] } } }),
    prisma.domain.count({ where: { statut: { not: "actif" } } }),
    prisma.message.count(),
    prisma.message.count({ where: { lu: false } }),
    prisma.review.count(),
    prisma.favorite.count({ where: { product: { publie: true } } }),
    prisma.user.findMany({
      where: { createdAt: { gte: ilY30Jours } },
      select: { createdAt: true },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: ilY30Jours } },
      select: { createdAt: true },
    }),
    prisma.order.groupBy({ by: ["source"], _count: { _all: true } }),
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
  const taux = tauxAffiches();
  const commissions = commissionsParSource.map((l) => {
    const baseCents =
      (l._sum.totalCents ?? 0) - (l._sum.fraisPortCents ?? 0);
    const tauxPct =
      l.source === "MARKETPLACE" ? taux.marketplacePct : taux.directPct;
    return {
      source: l.source,
      nbCommandes: l._count._all,
      baseCents,
      tauxPct,
      // Estimation à la grille en vigueur ; la commission figée à la
      // commande reste la référence comptable.
      estimeeCents: Math.round((baseCents * tauxPct) / 100),
      figeeCents: l._sum.commissionCents ?? 0,
    };
  });
  const LIBELLES_SOURCE: Record<string, string> = {
    MARKETPLACE: "Marketplace",
    DIRECT: "Direct (partage vendeur)",
    DOMAINE: "Domaine propre",
  };
  return {
    nbUtilisateurs,
    utilisateursParRole: ROLES.map((r) => ({
      role: r,
      libelle: LIBELLES_ROLE[r],
      total: utilisateursParRole.find((l) => l.role === r)?._count._all ?? 0,
    })),
    nbVendeurs,
    nbBoutiques,
    produitsPublies,
    produitsBrouillons,
    nbCommandes,
    reel: ca("stripe"),
    simulation: ca("simulation"),
    commissions,
    taux,
    sortiesEnAttente,
    domainesEnAttente,
    nbMessages,
    messagesNonLus,
    nbAvis,
    nbFavoris,
    inscriptions30j: serieQuotidienne(inscriptions30j.map((u) => u.createdAt)),
    commandes30j: serieQuotidienne(commandes30j.map((o) => o.createdAt)),
    sourcesCommandes: repartition(
      commandesParSource.map((l) => ({
        libelle: LIBELLES_SOURCE[l.source] ?? l.source,
        total: l._count._all,
      })),
    ),
  };
}

export const TAILLE_PAGE_ADMIN = 20;

export async function listerUtilisateursAdmin(
  role: string | null | undefined,
  options: { recherche?: string; page?: number } = {},
) {
  exigerAdmin(role);
  const recherche = options.recherche?.trim();
  const page = Math.max(1, options.page ?? 1);
  const where = recherche
    ? {
        OR: [
          { email: { contains: recherche, mode: "insensitive" as const } },
          { prenom: { contains: recherche, mode: "insensitive" as const } },
          { nom: { contains: recherche, mode: "insensitive" as const } },
          { shop: { nom: { contains: recherche, mode: "insensitive" as const } } },
          { shop: { slug: { contains: recherche, mode: "insensitive" as const } } },
        ],
      }
    : {};
  const [total, utilisateurs] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * TAILLE_PAGE_ADMIN,
      take: TAILLE_PAGE_ADMIN,
      // Jamais de passwordHash : sélection explicite des champs affichés.
      select: {
        id: true,
        email: true,
        prenom: true,
        nom: true,
        role: true,
        createdAt: true,
        shop: { select: { nom: true, slug: true } },
        _count: { select: { orders: true, reviews: true, favorites: true } },
      },
    }),
  ]);
  return {
    total,
    page,
    nbPages: Math.max(1, Math.ceil(total / TAILLE_PAGE_ADMIN)),
    utilisateurs: utilisateurs.map((u) => ({
      ...u,
      emailMasque: masquerEmail(u.email),
      email: undefined,
    })),
  };
}

export async function changerRoleAdmin(
  role: string | null | undefined,
  adminId: string,
  cibleId: string,
  nouveauRole: string,
) {
  exigerAdmin(role);
  const [cible, nbAdmins] = await Promise.all([
    prisma.user.findUnique({
      where: { id: cibleId },
      select: { id: true, role: true },
    }),
    prisma.user.count({ where: { role: "ADMIN" } }),
  ]);
  if (!cible) throw new Error("Utilisateur introuvable.");
  const erreur = verifierChangementRole({
    adminId,
    cibleId,
    roleActuel: cible.role,
    nouveauRole,
    nbAdmins,
  });
  if (erreur) throw new Error(erreur);
  const maj = await prisma.user.update({
    where: { id: cibleId },
    data: { role: nouveauRole as RoleAdmin },
    select: { id: true, role: true },
  });
  await journaliser(
    adminId,
    "role.change",
    "user",
    cibleId,
    `${cible.role} -> ${nouveauRole}`,
  );
  return maj;
}

/**
 * Révélation explicite d'un e-mail : journalisée, l'adresse elle-même
 * n'est pas recopiée dans le journal.
 */
export async function revelerEmailAdmin(
  role: string | null | undefined,
  adminId: string,
  cibleId: string,
) {
  exigerAdmin(role);
  const cible = await prisma.user.findUnique({
    where: { id: cibleId },
    select: { email: true },
  });
  if (!cible) throw new Error("Utilisateur introuvable.");
  await journaliser(adminId, "email.reveler", "user", cibleId);
  return cible.email;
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
      owner: { select: { id: true, email: true, role: true } },
      domains: { select: { hostname: true, statut: true, verifie: true } },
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

export async function listerCommandesAdmin(
  role: string | null | undefined,
  options: { statut?: string; source?: string; page?: number } = {},
) {
  exigerAdmin(role);
  const page = Math.max(1, options.page ?? 1);
  const where: Record<string, unknown> = {};
  if (options.statut) where.statut = options.statut;
  if (
    options.source &&
    ["MARKETPLACE", "DIRECT", "DOMAINE"].includes(options.source)
  ) {
    where.source = options.source;
  }
  const [total, commandes] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * TAILLE_PAGE_ADMIN,
      take: TAILLE_PAGE_ADMIN,
      select: {
        id: true,
        numero: true,
        statut: true,
        source: true,
        sourceDetail: true,
        modePaiement: true,
        totalCents: true,
        fraisPortCents: true,
        remiseCents: true,
        commissionCents: true,
        createdAt: true,
        shop: { select: { nom: true, slug: true } },
        client: { select: { email: true } },
        _count: { select: { items: true } },
      },
    }),
  ]);
  return {
    total,
    page,
    nbPages: Math.max(1, Math.ceil(total / TAILLE_PAGE_ADMIN)),
    commandes: commandes.map((c) => ({
      ...c,
      client: { email: masquerEmail(c.client.email) },
    })),
  };
}

/**
 * État des services de la plateforme : uniquement des booléens et des
 * compteurs, jamais de clé ni de secret.
 */
export async function etatServicesAdmin(role: string | null | undefined) {
  exigerAdmin(role);
  let baseOk = false;
  let latenceMs: number | null = null;
  try {
    const debut = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    latenceMs = Date.now() - debut;
    baseOk = true;
  } catch {
    baseOk = false;
  }
  const [sortiesEnAttente, messagesNonLus, conversations, domainesActifs] =
    await Promise.all([
      prisma.exitRequest.count({
        where: { status: { in: ["DEMANDEE", "EN_COURS"] } },
      }),
      prisma.message.count({ where: { lu: false } }),
      prisma.conversation.count(),
      prisma.domain.count({ where: { statut: "actif", verifie: true } }),
    ]);
  const taux = tauxAffiches();
  return {
    stripeConfigure: stripeConfigure(),
    modeSimulation: !stripeConfigure(),
    taux,
    baseOk,
    latenceMs,
    sortiesEnAttente,
    messagesNonLus,
    conversations,
    domainesActifs,
    environnement: process.env.VERCEL_ENV ?? "local",
    // Identifiant de déploiement Vercel si présent (pas un secret).
    deploiement: process.env.VERCEL_DEPLOYMENT_ID ?? null,
  };
}

export async function listerJournalAdmin(
  role: string | null | undefined,
  page = 1,
) {
  exigerAdmin(role);
  const p = Math.max(1, page);
  const [total, entrees] = await Promise.all([
    prisma.adminLog.count(),
    prisma.adminLog.findMany({
      orderBy: { createdAt: "desc" },
      skip: (p - 1) * TAILLE_PAGE_ADMIN,
      take: TAILLE_PAGE_ADMIN,
      select: {
        id: true,
        action: true,
        cibleType: true,
        cibleId: true,
        detail: true,
        createdAt: true,
        admin: { select: { email: true } },
      },
    }),
  ]);
  return {
    total,
    page: p,
    nbPages: Math.max(1, Math.ceil(total / TAILLE_PAGE_ADMIN)),
    entrees: entrees.map((e) => ({
      ...e,
      admin: { email: masquerEmail(e.admin.email) },
    })),
  };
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
  adminId?: string,
) {
  exigerAdmin(role);
  if (!(STATUTS_SORTIE as readonly string[]).includes(statut)) {
    throw new Error("Statut de sortie inconnu.");
  }
  const demande = await prisma.exitRequest.update({
    where: { id: demandeId },
    data: { status: statut as (typeof STATUTS_SORTIE)[number] },
  });
  await journaliser(
    adminId,
    "sortie.statut",
    "exitRequest",
    demandeId,
    `-> ${statut} (boutique ${demande.shopId})`,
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
  adminId?: string,
) {
  exigerAdmin(role);
  const domaine = await prisma.domain.update({
    where: { id: domaineId },
    data: { statut: "actif", verifie: true },
  });
  await journaliser(
    adminId,
    "domaine.activer",
    "domain",
    domaineId,
    domaine.hostname,
  );
  return domaine;
}

export async function desactiverDomaineAdmin(
  role: string | null | undefined,
  domaineId: string,
  adminId?: string,
) {
  exigerAdmin(role);
  const domaine = await prisma.domain.update({
    where: { id: domaineId },
    data: { statut: "en_attente", verifie: false },
  });
  await journaliser(
    adminId,
    "domaine.desactiver",
    "domain",
    domaineId,
    domaine.hostname,
  );
  return domaine;
}

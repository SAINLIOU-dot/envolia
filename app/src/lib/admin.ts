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

/**
 * Garde-fous de suppression d'un compte par l'admin (logique pure, testée).
 * La suppression est définitive et en cascade (boutique, produits,
 * commandes simulation, avis, messages) : elle sert au nettoyage des
 * comptes de test et aux demandes de suppression, jamais à effacer une
 * activité réelle. Refus si :
 * - on vise son propre compte ou un compte ADMIN ;
 * - le compte ou sa boutique a une commande réelle (hors simulation) ;
 * - un contrat de financement existe sur la boutique ;
 * - le compte a écrit dans le journal d'audit (trace à conserver) ;
 * - la boutique a un compte Stripe actif branché.
 */
export function verifierSuppressionUtilisateur(params: {
  adminId: string;
  cibleId: string;
  roleCible: string;
  nbCommandesReelles: number;
  nbContratsFinancement: number;
  nbJournauxAdmin: number;
  stripeActif: boolean;
}): string | null {
  if (params.cibleId === params.adminId) {
    return "Vous ne pouvez pas supprimer votre propre compte depuis la console.";
  }
  if (params.roleCible === "ADMIN") {
    return "Un compte administrateur ne se supprime pas depuis la console.";
  }
  if (params.nbCommandesReelles > 0) {
    return "Suppression refusée : ce compte ou sa boutique a des commandes réelles (hors simulation), à conserver.";
  }
  if (params.nbContratsFinancement > 0) {
    return "Suppression refusée : un contrat de financement existe sur cette boutique.";
  }
  if (params.nbJournauxAdmin > 0) {
    return "Suppression refusée : ce compte a écrit dans le journal d'audit, sa trace doit rester.";
  }
  if (params.stripeActif) {
    return "Suppression refusée : la boutique a un compte Stripe actif branché.";
  }
  return null;
}

/** Seules les commandes simulation se suppriment ; une commande réelle reste. */
export function verifierSuppressionCommande(
  modePaiement: string,
): string | null {
  if (modePaiement !== "simulation") {
    return "Seules les commandes en simulation peuvent être supprimées.";
  }
  return null;
}

export async function listerAvisAdmin(role: string | null | undefined) {
  exigerAdmin(role);
  const avis = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      shop: { select: { nom: true, slug: true } },
      product: { select: { nom: true } },
      author: { select: { email: true, prenom: true, nom: true } },
    },
  });
  return avis.map((a) => ({
    ...a,
    author: { ...a.author, emailMasque: masquerEmail(a.author.email) },
  }));
}

export async function supprimerAvisAdmin(
  role: string | null | undefined,
  adminId: string,
  avisId: string,
) {
  exigerAdmin(role);
  const avis = await prisma.review.findUnique({ where: { id: avisId } });
  if (!avis) throw new Error("Avis introuvable.");
  await prisma.$transaction([
    prisma.review.delete({ where: { id: avisId } }),
    prisma.adminLog.create({
      data: {
        adminId,
        action: "avis.supprimer",
        cibleType: "review",
        cibleId: avisId,
        detail: `note ${avis.note}/5, boutique ${avis.shopId}`,
      },
    }),
  ]);
  return avis;
}

export async function supprimerCommandeSimulationAdmin(
  role: string | null | undefined,
  adminId: string,
  commandeId: string,
) {
  exigerAdmin(role);
  const commande = await prisma.order.findUnique({
    where: { id: commandeId },
  });
  if (!commande) throw new Error("Commande introuvable.");
  const refus = verifierSuppressionCommande(commande.modePaiement);
  if (refus) throw new Error(refus);
  await prisma.$transaction([
    prisma.orderItem.deleteMany({ where: { orderId: commandeId } }),
    prisma.order.delete({ where: { id: commandeId } }),
    prisma.adminLog.create({
      data: {
        adminId,
        action: "commande.simulation.supprimer",
        cibleType: "order",
        cibleId: commandeId,
        detail: commande.numero,
      },
    }),
  ]);
  return commande;
}

/**
 * Suppression définitive d'un compte et de tout ce qui s'y rattache, en
 * une transaction : commandes simulation (comme client et sur sa
 * boutique), avis, conversations et messages, favoris, likes, shorts,
 * codes promo, domaines, demandes de sortie, produits, boutique, compte.
 * Les garde-fous de verifierSuppressionUtilisateur s'appliquent avant.
 * Aucun restock : les commandes simulation ne décrémentent plus le stock.
 */
export async function supprimerUtilisateurAdmin(
  role: string | null | undefined,
  adminId: string,
  cibleId: string,
) {
  exigerAdmin(role);
  const cible = await prisma.user.findUnique({
    where: { id: cibleId },
    include: { shop: { select: { id: true, slug: true, stripeStatut: true, stripeAccountId: true } } },
  });
  if (!cible) throw new Error("Compte introuvable.");
  const shopId = cible.shop?.id;
  const perimetreCommandes = shopId
    ? { OR: [{ clientId: cibleId }, { shopId }] }
    : { clientId: cibleId };
  const [nbCommandesReelles, nbContrats, nbJournaux] = await Promise.all([
    prisma.order.count({
      where: { ...perimetreCommandes, modePaiement: { not: "simulation" } },
    }),
    shopId
      ? prisma.rbfContract.count({ where: { shopId } })
      : Promise.resolve(0),
    prisma.adminLog.count({ where: { adminId: cibleId } }),
  ]);
  const refus = verifierSuppressionUtilisateur({
    adminId,
    cibleId,
    roleCible: cible.role,
    nbCommandesReelles,
    nbContratsFinancement: nbContrats,
    nbJournauxAdmin: nbJournaux,
    stripeActif: Boolean(
      cible.shop?.stripeAccountId && cible.shop.stripeStatut === "actif",
    ),
  });
  if (refus) throw new Error(refus);

  const bilan = await prisma.$transaction(
    async (tx) => {
      const commandes = await tx.order.findMany({
        where: perimetreCommandes,
        select: { id: true },
      });
      const conversations = await tx.conversation.findMany({
        where: shopId
          ? { OR: [{ clientId: cibleId }, { shopId }] }
          : { clientId: cibleId },
        select: { id: true },
      });
      const compte = {
        commandes: commandes.length,
        conversations: conversations.length,
        avis: 0,
        produits: 0,
      };
      await tx.message.deleteMany({
        where: {
          OR: [
            { auteurId: cibleId },
            { conversationId: { in: conversations.map((c) => c.id) } },
          ],
        },
      });
      await tx.conversation.deleteMany({
        where: { id: { in: conversations.map((c) => c.id) } },
      });
      const avis = await tx.review.deleteMany({
        where: shopId
          ? { OR: [{ authorId: cibleId }, { shopId }] }
          : { authorId: cibleId },
      });
      compte.avis = avis.count;
      await tx.orderItem.deleteMany({
        where: { orderId: { in: commandes.map((c) => c.id) } },
      });
      await tx.order.deleteMany({
        where: { id: { in: commandes.map((c) => c.id) } },
      });
      await tx.favorite.deleteMany({
        where: shopId
          ? { OR: [{ userId: cibleId }, { product: { shopId } }] }
          : { userId: cibleId },
      });
      await tx.shortLike.deleteMany({ where: { userId: cibleId } });
      if (shopId) {
        await tx.short.deleteMany({ where: { shopId } });
        await tx.promoCode.deleteMany({ where: { shopId } });
        await tx.domain.deleteMany({ where: { shopId } });
        await tx.exitRequest.deleteMany({ where: { shopId } });
        const produits = await tx.product.deleteMany({ where: { shopId } });
        compte.produits = produits.count;
        await tx.shop.delete({ where: { id: shopId } });
      }
      await tx.user.delete({ where: { id: cibleId } });
      await tx.adminLog.create({
        data: {
          adminId,
          action: "utilisateur.supprimer",
          cibleType: "user",
          cibleId,
          detail:
            `${masquerEmail(cible.email)} · rôle ${cible.role}` +
            (cible.shop ? ` · boutique ${cible.shop.slug}` : "") +
            ` · ${compte.commandes} commande(s) simulation, ${compte.avis} avis, ` +
            `${compte.conversations} conversation(s), ${compte.produits} produit(s)`,
        },
      });
      return compte;
    },
    { timeout: 20000 },
  );
  return { emailMasque: masquerEmail(cible.email), ...bilan };
}

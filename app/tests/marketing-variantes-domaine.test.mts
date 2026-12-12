/**
 * Tests marketing léger + variantes/personnalisation + domaine propre :
 * liens de partage et cookie source (purs), résolution d'hôte (pure),
 * commission différenciée par source, variantes (prix différentiel,
 * stock par variante, choix obligatoire), personnalisation portée
 * panier -> commande, décrément de stock variante + produit miroir.
 * Base de test jetable requise.
 * Lancer : npm run test:marketing-variantes-domaine
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const cmd = await import("../src/lib/commandes");
const catalogue = await import("../src/lib/catalogue");
const partage = await import("../src/lib/partage");
const domaine = await import("../src/lib/domaine");
const { variantesSchema } = await import("../src/lib/validation");

const suffixe = Date.now().toString(36);
let clientId: string;
let shopId: string;
let produitVariantes: string;
let varianteS: string;
let varianteL: string;
let produitPerso: string;
let produitSimple: string;

before(async () => {
  const client = await prisma.user.create({
    data: {
      email: `client-mvd-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      role: "CLIENT",
    },
  });
  clientId = client.id;
  const vendeur = await prisma.user.create({
    data: {
      email: `vendeur-mvd-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      role: "SELLER",
      shop: {
        create: {
          nom: "Boutique MVD",
          slug: `boutique-mvd-${suffixe}`,
          theme: { nom: "classique", couleur: "#2f6fed" },
        },
      },
    },
    include: { shop: true },
  });
  shopId = vendeur.shop!.id;

  const avecVariantes = await catalogue.creerProduit(shopId, {
    nom: "T-shirt brodé",
    description: null,
    prixCents: 3000,
    stock: 0,
    categorie: "Textile",
    photos: [],
    publie: true,
    typeVariante: "Taille",
    variantes: [
      { nom: "S", prixDiffCents: -500, stock: 3 },
      { nom: "L", prixDiffCents: 200, stock: 2 },
    ],
  });
  produitVariantes = avecVariantes.id;
  varianteS = avecVariantes.variants.find((v) => v.nom === "S")!.id;
  varianteL = avecVariantes.variants.find((v) => v.nom === "L")!.id;
  // Stock produit = somme miroir des variantes.
  assert.equal(avecVariantes.stock, 5);

  const perso = await catalogue.creerProduit(shopId, {
    nom: "Mug gravé",
    description: null,
    prixCents: 1500,
    stock: 10,
    categorie: "Maison",
    photos: [],
    publie: true,
    personnalisable: true,
    libellePersonnalisation: "Prénom à graver",
  });
  produitPerso = perso.id;

  const simple = await catalogue.creerProduit(shopId, {
    nom: "Produit simple",
    description: null,
    prixCents: 1000,
    stock: 10,
    categorie: null,
    photos: [],
    publie: true,
  });
  produitSimple = simple.id;
});

after(async () => {
  await prisma.orderItem.deleteMany({ where: { order: { shopId } } });
  await prisma.order.deleteMany({ where: { shopId } });
  await prisma.product.deleteMany({ where: { shopId } });
  await prisma.shop.deleteMany({ where: { id: shopId } });
  await prisma.user.deleteMany({ where: { email: { contains: suffixe } } });
  await prisma.$disconnect();
});

/* ---------- Partage (pur) ---------- */

test("liens de partage : source tracée et URL officielles", () => {
  const url = partage.urlPartageBoutique("https://envolia.vercel.app/", "sns");
  assert.equal(url, "https://envolia.vercel.app/boutique/sns?source=partage");
  const liens = partage.liensPartage({ url, texte: "Ma boutique" });
  const parReseau = new Map(liens.map((l) => [l.reseau, l.href]));
  assert.ok(parReseau.get("whatsapp")!.startsWith("https://wa.me/?text="));
  assert.ok(parReseau.get("facebook")!.includes("facebook.com/sharer/sharer.php?u="));
  assert.ok(parReseau.get("x")!.includes("twitter.com/intent/tweet"));
  assert.ok(parReseau.get("pinterest")!.includes("pinterest.com/pin/create/button/"));
  assert.ok(parReseau.get("email")!.startsWith("mailto:"));
  assert.ok(decodeURIComponent(parReseau.get("whatsapp")!).includes("source=partage"));
});

test("cookie source : ne crédite que la boutique partagée", () => {
  const cookie = partage.valeurCookiePartage("sns");
  assert.equal(partage.estPartageDeLaBoutique(cookie, "sns"), true);
  assert.equal(partage.estPartageDeLaBoutique(cookie, "autre"), false);
  assert.equal(partage.estPartageDeLaBoutique(null, "sns"), false);
  assert.equal(partage.estPartageDeLaBoutique("partage", "sns"), false);
});

/* ---------- Domaine propre (pur) ---------- */

test("normalisation et validation du domaine vendeur", () => {
  assert.equal(domaine.normaliserHostname("www.Mon-Atelier.fr"), "www.mon-atelier.fr");
  assert.equal(
    domaine.normaliserHostname("https://mon-atelier.fr/boutique"),
    "mon-atelier.fr",
  );
  assert.equal(domaine.normaliserHostname("pas un domaine"), null);
  assert.equal(domaine.normaliserHostname("localhost"), null);
  assert.equal(domaine.normaliserHostname("envolia.vercel.app"), null);
  assert.equal(domaine.normaliserHostname("-invalide.fr"), null);
});

test("résolution d'hôte : racine et produit réécrits, reste inchangé", () => {
  const domaines = [{ hostname: "www.mon-atelier.fr", slug: "atelier" }];
  assert.deepEqual(domaine.cheminPourDomaine("www.mon-atelier.fr", "/", domaines), {
    slug: "atelier",
    chemin: "/boutique/atelier",
  });
  assert.deepEqual(
    domaine.cheminPourDomaine("www.mon-atelier.fr:443", "/produit/abc123", domaines),
    { slug: "atelier", chemin: "/boutique/atelier/produit/abc123" },
  );
  assert.equal(domaine.cheminPourDomaine("www.mon-atelier.fr", "/panier", domaines), null);
  assert.equal(domaine.cheminPourDomaine("autre.fr", "/", domaines), null);
  assert.equal(domaine.estHotePlateforme("envolia.vercel.app"), true);
  assert.equal(domaine.estHotePlateforme("www.mon-atelier.fr"), false);
});

test("instructions DNS : CNAME Vercel + TXT de vérification", () => {
  const lignes = domaine.instructionsDns("www.mon-atelier.fr", "envolia-verification=abc");
  assert.equal(lignes[0].type, "CNAME");
  assert.equal(lignes[0].valeur, "cname.vercel-dns.com");
  assert.equal(lignes[1].type, "TXT");
  assert.equal(lignes[1].nom, "_envolia.www.mon-atelier.fr");
  assert.equal(lignes[1].valeur, "envolia-verification=abc");
});

/* ---------- Commission par source (pur) ---------- */

test("commission différenciée : direct réduit, repli, défaut 0", () => {
  const env = { COMMISSION_PCT: "10", COMMISSION_DIRECT_PCT: "3" } as NodeJS.ProcessEnv;
  assert.equal(cmd.tauxCommissionPourSource("MARKETPLACE", env), 10);
  assert.equal(cmd.tauxCommissionPourSource("DOMAINE", env), 3);
  assert.equal(cmd.tauxCommissionPourSource("DIRECT", env), 3);
  const sansDirect = { COMMISSION_PCT: "10" } as NodeJS.ProcessEnv;
  assert.equal(cmd.tauxCommissionPourSource("DIRECT", sansDirect), 10);
  assert.equal(cmd.tauxCommissionPourSource("MARKETPLACE", {} as NodeJS.ProcessEnv), 0);
  assert.equal(cmd.tauxCommissionPourSource("DIRECT", {} as NodeJS.ProcessEnv), 0);
});

test("validation variantes : différentiel signé, doublons refusés", () => {
  const ok = variantesSchema.safeParse([
    { nom: "S", prixDiff: "-1,50", stock: 2 },
    { nom: "L", prixDiff: "2", stock: 1 },
    { nom: "M", prixDiff: "", stock: 0 },
  ]);
  assert.ok(ok.success);
  assert.deepEqual(
    ok.data.map((v) => v.prixDiff),
    [-150, 200, 0],
  );
  const doublon = variantesSchema.safeParse([
    { nom: "S", prixDiff: "", stock: 1 },
    { nom: "s", prixDiff: "", stock: 1 },
  ]);
  assert.equal(doublon.success, false);
});

/* ---------- Variantes et personnalisation (base) ---------- */

test("commande variante : prix différentiel figé, stocks décrémentés", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId,
    lignes: [{ produitId: produitVariantes, varianteId: varianteL, quantite: 1 }],
    source: "DIRECT",
    sourceDetail: "partage",
  });
  assert.equal(order.totalCents, 3200); // 30,00 + 2,00
  assert.equal(order.source, "DIRECT");
  assert.equal(order.sourceDetail, "partage");
  assert.equal(order.items[0].prixCents, 3200);
  assert.equal(order.items[0].varianteNom, "Taille : L");
  const variante = await prisma.productVariant.findUnique({ where: { id: varianteL } });
  assert.equal(variante!.stock, 1);
  const produit = await prisma.product.findUnique({ where: { id: produitVariantes } });
  assert.equal(produit!.stock, 4); // somme miroir
});

test("variante obligatoire et stock par variante contrôlé", async () => {
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId,
      lignes: [{ produitId: produitVariantes, quantite: 1 }],
      modePaiement: "simulation",
    }),
    /Choisissez/,
  );
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId,
      lignes: [{ produitId: produitVariantes, varianteId: varianteS, quantite: 4 }],
      modePaiement: "simulation",
    }),
    /Stock insuffisant/,
  );
  // Variante inconnue : refusée.
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId,
      lignes: [{ produitId: produitVariantes, varianteId: "inexistante", quantite: 1 }],
      modePaiement: "simulation",
    }),
    /Choisissez/,
  );
});

test("personnalisation : requise, bornée, portée jusqu'à la commande", async () => {
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId,
      lignes: [{ produitId: produitPerso, quantite: 1 }],
      modePaiement: "simulation",
    }),
    /Prénom à graver/,
  );
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId,
      lignes: [
        { produitId: produitPerso, quantite: 1, personnalisation: "x".repeat(101) },
      ],
      modePaiement: "simulation",
    }),
    /100 caractères/,
  );
  const order = await cmd.commandeSimulee({
    clientId,
    shopId,
    lignes: [
      { produitId: produitPerso, quantite: 1, personnalisation: "Léa" },
      { produitId: produitPerso, quantite: 2, personnalisation: "Noah" },
    ],
  });
  assert.equal(order.items.length, 2);
  assert.deepEqual(
    order.items.map((i) => i.personnalisation).sort(),
    ["Léa", "Noah"],
  );
  assert.equal(order.totalCents, 4500);
});

test("commission appliquée selon la source de la commande", async () => {
  const avant = { ...process.env };
  process.env.COMMISSION_PCT = "10";
  process.env.COMMISSION_DIRECT_PCT = "2";
  try {
    const marketplace = await cmd.creerCommande({
      clientId,
      shopId,
      lignes: [{ produitId: produitSimple, quantite: 1 }],
      modePaiement: "simulation",
      source: "MARKETPLACE",
    });
    assert.equal(marketplace.commissionCents, 100);
    const direct = await cmd.creerCommande({
      clientId,
      shopId,
      lignes: [{ produitId: produitSimple, quantite: 1 }],
      modePaiement: "simulation",
      source: "DOMAINE",
      sourceDetail: "www.mon-atelier.fr",
    });
    assert.equal(direct.commissionCents, 20);
    assert.equal(direct.sourceDetail, "www.mon-atelier.fr");
  } finally {
    process.env.COMMISSION_PCT = avant.COMMISSION_PCT;
    process.env.COMMISSION_DIRECT_PCT = avant.COMMISSION_DIRECT_PCT;
  }
});

test("édition produit : variantes synchronisées par id", async () => {
  const modifie = await catalogue.modifierProduit(shopId, produitVariantes, {
    nom: "T-shirt brodé",
    description: null,
    prixCents: 3000,
    stock: 0,
    categorie: "Textile",
    photos: [],
    publie: true,
    typeVariante: "Taille",
    variantes: [
      { id: varianteS, nom: "S", prixDiffCents: -500, stock: 3 },
      { nom: "XL", prixDiffCents: 400, stock: 1 },
    ],
  });
  assert.ok(modifie);
  assert.equal(modifie!.variants.length, 2);
  assert.ok(modifie!.variants.some((v) => v.id === varianteS));
  assert.ok(!modifie!.variants.some((v) => v.id === varianteL));
  assert.equal(modifie!.stock, 4);
  // L'historique garde le nom figé malgré la suppression de la variante L.
  const item = await prisma.orderItem.findFirst({
    where: { productId: produitVariantes, varianteNom: "Taille : L" },
  });
  assert.ok(item);
  assert.equal(item!.variantId, null);
});

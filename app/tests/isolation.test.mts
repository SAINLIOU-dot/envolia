/**
 * Tests d'isolation multi-tenant (Sprint 2).
 * Exigent une base de test : DATABASE_URL doit pointer vers une base
 * jetable. Lancer : npm run test:isolation
 * Le vendeur A ne doit ni lire en édition, ni modifier, ni supprimer
 * les produits du vendeur B ; les brouillons restent invisibles du public.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

// Import dynamique : DATABASE_URL doit être défini avant le client Prisma.
const { prisma } = await import("../src/lib/prisma");
const catalogue = await import("../src/lib/catalogue");

const suffixe = Date.now().toString(36);
let shopA: string, shopB: string, produitB: string, brouillonB: string;

async function creerVendeur(nom: string) {
  const user = await prisma.user.create({
    data: {
      email: `${nom}-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      role: "SELLER",
      shop: {
        create: {
          nom: `Boutique ${nom}`,
          slug: `boutique-${nom}-${suffixe}`,
          theme: { nom: "classique", couleur: "#2f6fed" },
        },
      },
    },
    include: { shop: true },
  });
  return user.shop!;
}

before(async () => {
  const a = await creerVendeur("a");
  const b = await creerVendeur("b");
  shopA = a.id;
  shopB = b.id;
  const p = await catalogue.creerProduit(shopB, {
    nom: "Produit de B",
    description: null,
    prixCents: 1000,
    stock: 5,
    categorie: "Test",
    photos: [],
    publie: true,
  });
  produitB = p.id;
  const br = await catalogue.creerProduit(shopB, {
    nom: "Brouillon de B",
    description: null,
    prixCents: 500,
    stock: 5,
    categorie: "Test",
    photos: [],
    publie: false,
  });
  brouillonB = br.id;
});

after(async () => {
  await prisma.product.deleteMany({ where: { shopId: { in: [shopA, shopB] } } });
  await prisma.shop.deleteMany({ where: { id: { in: [shopA, shopB] } } });
  await prisma.user.deleteMany({ where: { email: { contains: suffixe } } });
  await prisma.$disconnect();
});

test("A ne peut pas lire en édition le produit de B", async () => {
  assert.equal(await catalogue.obtenirProduitVendeur(shopA, produitB), null);
  assert.ok(await catalogue.obtenirProduitVendeur(shopB, produitB));
});

test("A ne peut pas modifier le produit de B", async () => {
  const resultat = await catalogue.modifierProduit(shopA, produitB, {
    nom: "Piraté",
    description: null,
    prixCents: 1,
    stock: 0,
    categorie: null,
    photos: [],
    publie: true,
  });
  assert.equal(resultat, null);
  const intact = await catalogue.obtenirProduitVendeur(shopB, produitB);
  assert.equal(intact?.nom, "Produit de B");
  assert.equal(intact?.prixCents, 1000);
});

test("A ne peut pas supprimer le produit de B", async () => {
  assert.equal(await catalogue.supprimerProduit(shopA, produitB), false);
  assert.ok(await catalogue.obtenirProduitVendeur(shopB, produitB));
});

test("la liste de A ne contient pas les produits de B", async () => {
  const listeA = await catalogue.listerProduitsVendeur(shopA);
  assert.ok(listeA.every((p) => p.shopId === shopA));
  assert.ok(!listeA.some((p) => p.id === produitB));
});

test("le brouillon de B est invisible du public, le publié est visible", async () => {
  const slugB = (await prisma.shop.findUnique({ where: { id: shopB } }))!.slug;
  assert.equal(await catalogue.produitPublic(slugB, brouillonB), null);
  assert.ok(await catalogue.produitPublic(slugB, produitB));
  const publies = await catalogue.produitsPubliesBoutique(shopB);
  assert.ok(publies.every((p) => p.publie));
  assert.ok(!publies.some((p) => p.id === brouillonB));
});

test("B peut modifier et supprimer ses propres produits", async () => {
  const modifie = await catalogue.modifierProduit(shopB, brouillonB, {
    nom: "Brouillon renommé",
    description: null,
    prixCents: 600,
    stock: 3,
    categorie: "Test",
    photos: [],
    publie: false,
  });
  assert.equal(modifie?.nom, "Brouillon renommé");
  assert.equal(await catalogue.supprimerProduit(shopB, brouillonB), true);
});

/**
 * Tests Sprint 3 : commission (plusieurs taux dont 0), commande simulée,
 * décrément de stock, idempotence webhook/confirmation, isolation des
 * commandes client et vendeur. Base de test jetable requise.
 * Lancer : npm run test:commandes
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const cmd = await import("../src/lib/commandes");

const suffixe = Date.now().toString(36);
let clientId: string, autreClientId: string;
let shopA: string, shopB: string, produitA: string;

async function creerUtilisateur(nom: string, vendeur: boolean) {
  return prisma.user.create({
    data: {
      email: `${nom}-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      role: vendeur ? "SELLER" : "CLIENT",
      ...(vendeur
        ? {
            shop: {
              create: {
                nom: `Boutique ${nom}`,
                slug: `boutique-${nom}-${suffixe}`,
                theme: { nom: "classique", couleur: "#2f6fed" },
              },
            },
          }
        : {}),
    },
    include: { shop: true },
  });
}

before(async () => {
  clientId = (await creerUtilisateur("client", false)).id;
  autreClientId = (await creerUtilisateur("autre", false)).id;
  shopA = (await creerUtilisateur("va", true)).shop!.id;
  shopB = (await creerUtilisateur("vb", true)).shop!.id;
  const p = await prisma.product.create({
    data: { shopId: shopA, nom: "Savon test", prixCents: 1000, stock: 10, publie: true, photos: [] },
  });
  produitA = p.id;
});

after(async () => {
  await prisma.orderItem.deleteMany({ where: { order: { shopId: { in: [shopA, shopB] } } } });
  await prisma.order.deleteMany({ where: { shopId: { in: [shopA, shopB] } } });
  await prisma.product.deleteMany({ where: { shopId: { in: [shopA, shopB] } } });
  await prisma.shop.deleteMany({ where: { id: { in: [shopA, shopB] } } });
  await prisma.user.deleteMany({ where: { email: { contains: suffixe } } });
  await prisma.stripeEvent.deleteMany({ where: { id: { contains: suffixe } } });
  await prisma.$disconnect();
});

test("commission : 0 par défaut, calculs exacts à plusieurs taux", () => {
  assert.equal(cmd.tauxCommissionPct({} as NodeJS.ProcessEnv), 0);
  assert.equal(cmd.tauxCommissionPct({ COMMISSION_PCT: "" } as NodeJS.ProcessEnv), 0);
  assert.equal(cmd.tauxCommissionPct({ COMMISSION_PCT: "abc" } as NodeJS.ProcessEnv), 0);
  assert.equal(cmd.calculerCommission(10000, 0), 0);
  assert.equal(cmd.calculerCommission(10000, 10), 1000);
  assert.equal(cmd.calculerCommission(999, 10), 100); // arrondi au centime
  assert.equal(cmd.calculerCommission(10000, 2.5), 250);
});

test("commande simulée : total serveur, stock décrémenté, statut payée-simulée", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 3 }],
    commissionPct: 10,
  });
  assert.equal(order.totalCents, 3000);
  assert.equal(order.commissionCents, 300);
  assert.equal(order.statut, "payee_simulee");
  assert.equal(order.modePaiement, "simulation");
  assert.equal(order.source, "MARKETPLACE");
  const produit = await prisma.product.findUnique({ where: { id: produitA } });
  assert.equal(produit?.stock, 7);
});

test("confirmation idempotente : rejouer ne décrémente pas deux fois", async () => {
  const order = await cmd.creerCommande({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 2 }],
    modePaiement: "stripe",
    commissionPct: 0,
  });
  assert.equal(order.commissionCents, 0);
  const une = await cmd.confirmerCommande(order.id, { stripePaymentId: "pi_test" });
  const deux = await cmd.confirmerCommande(order.id, { stripePaymentId: "pi_test" });
  assert.equal(une.statut, "payee");
  assert.equal(deux.statut, "payee");
  const produit = await prisma.product.findUnique({ where: { id: produitA } });
  assert.equal(produit?.stock, 5); // 7 - 2, une seule fois
});

test("webhook idempotent : événement rejoué ignoré, stock intact", async () => {
  const order = await cmd.creerCommande({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 1 }],
    modePaiement: "stripe",
  });
  const event = {
    id: `evt_test_${suffixe}`,
    type: "checkout.session.completed",
    data: { object: { metadata: { orderId: order.id }, payment_intent: "pi_wh" } },
  };
  assert.equal(await cmd.traiterEvenementStripe(event), "traite");
  assert.equal(await cmd.traiterEvenementStripe(event), "doublon");
  const produit = await prisma.product.findUnique({ where: { id: produitA } });
  assert.equal(produit?.stock, 4); // 5 - 1, une seule fois
  const apres = await prisma.order.findUnique({ where: { id: order.id } });
  assert.equal(apres?.statut, "payee");
  assert.equal(apres?.stripePaymentId, "pi_wh");
});

test("stock insuffisant et produit d'une autre boutique refusés", async () => {
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId: shopA,
      lignes: [{ produitId: produitA, quantite: 999 }],
      modePaiement: "simulation",
    }),
    /Stock insuffisant/,
  );
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId: shopB, // produit de A commandé via la boutique B
      lignes: [{ produitId: produitA, quantite: 1 }],
      modePaiement: "simulation",
    }),
    /plus disponible/,
  );
});

test("isolation : client et vendeur ne voient que leurs commandes", async () => {
  const miennes = await cmd.listerCommandesClient(clientId);
  assert.ok(miennes.length >= 3);
  assert.ok(miennes.every((c) => c.clientId === clientId));
  const autres = await cmd.listerCommandesClient(autreClientId);
  assert.equal(autres.length, 0);
  const recuesA = await cmd.listerCommandesVendeur(shopA);
  assert.ok(recuesA.every((c) => c.shopId === shopA));
  const recuesB = await cmd.listerCommandesVendeur(shopB);
  assert.equal(recuesB.length, 0);
});

test("statut vendeur : B ne peut pas expédier une commande de A, A peut", async () => {
  const [commande] = await cmd.listerCommandesVendeur(shopA);
  assert.equal(await cmd.changerStatutVendeur(shopB, commande.id, "expediee"), false);
  assert.equal(await cmd.changerStatutVendeur(shopA, commande.id, "expediee"), true);
  assert.equal(await cmd.changerStatutVendeur(shopA, commande.id, "livree"), true);
});

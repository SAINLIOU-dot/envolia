/**
 * Tests livraison + codes promo : calculs purs (franco, remise plafonnée),
 * commande complète (port figé, remise, commission hors port), promo
 * expiré/quota/désactivé/autre boutique, incrément et restitution des
 * utilisations, suivi d'expédition isolé. Base de test jetable requise.
 * Lancer : npm run test:livraison-promo
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const cmd = await import("../src/lib/commandes");
const tar = await import("../src/lib/tarification");
const { promoSchema, livraisonSchema } = await import("../src/lib/validation");

const suffixe = Date.now().toString(36);
let clientId: string;
let shopA: string, shopB: string, produitA: string, produitB: string;

async function creerVendeur(nom: string, reglages: object = {}) {
  const u = await prisma.user.create({
    data: {
      email: `${nom}-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      role: "SELLER",
      shop: {
        create: {
          nom: `Boutique ${nom}`,
          slug: `boutique-${nom}-${suffixe}`,
          theme: { nom: "classique", couleur: "#2f6fed" },
          ...reglages,
        },
      },
    },
    include: { shop: true },
  });
  return u.shop!.id;
}

before(async () => {
  const client = await prisma.user.create({
    data: {
      email: `client-lp-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      role: "CLIENT",
    },
  });
  clientId = client.id;
  // Boutique A : port 4,90 €, franco dès 50 €.
  shopA = await creerVendeur("lpa", {
    fraisPortCents: 490,
    francoSeuilCents: 5000,
    delaiExpeditionJours: 2,
  });
  shopB = await creerVendeur("lpb");
  produitA = (
    await prisma.product.create({
      data: { shopId: shopA, nom: "Produit A", prixCents: 2000, stock: 50, publie: true, photos: [] },
    })
  ).id;
  produitB = (
    await prisma.product.create({
      data: { shopId: shopB, nom: "Produit B", prixCents: 1000, stock: 50, publie: true, photos: [] },
    })
  ).id;
  await prisma.promoCode.createMany({
    data: [
      { shopId: shopA, code: "BIENVENUE10", type: "pourcentage", valeur: 10 },
      { shopId: shopA, code: "CINQEUROS", type: "montant", valeur: 500 },
      { shopId: shopA, code: "EXPIRE", type: "pourcentage", valeur: 20, dateExpiration: new Date(Date.now() - 86400000) },
      { shopId: shopA, code: "DESACTIVE", type: "pourcentage", valeur: 20, actif: false },
      { shopId: shopA, code: "UNIQUE", type: "pourcentage", valeur: 50, utilisationMax: 1 },
      { shopId: shopB, code: "AUTREBOUTIQUE", type: "pourcentage", valeur: 30 },
    ],
  });
});

after(async () => {
  await prisma.$disconnect();
});

/* ---------- Calculs purs ---------- */

test("frais de port : forfait, franco au seuil, manque pour franco", () => {
  const reglages = { fraisPortCents: 490, francoSeuilCents: 5000 };
  assert.equal(tar.calculerFraisPort(reglages, 4999), 490);
  assert.equal(tar.calculerFraisPort(reglages, 5000), 0);
  assert.equal(tar.calculerFraisPort(reglages, 9000), 0);
  assert.equal(tar.calculerFraisPort({ fraisPortCents: 0, francoSeuilCents: null }, 100), 0);
  assert.equal(tar.calculerFraisPort({ fraisPortCents: 490, francoSeuilCents: null }, 99999), 490);
  assert.equal(tar.manquePourFranco(reglages, 4000), 1000);
  assert.equal(tar.manquePourFranco(reglages, 5000), null);
});

test("remise : pourcentage, montant, plafonnée au sous-total", () => {
  assert.equal(tar.calculerRemise({ type: "pourcentage", valeur: 10 }, 2000), 200);
  assert.equal(tar.calculerRemise({ type: "montant", valeur: 500 }, 2000), 500);
  assert.equal(tar.calculerRemise({ type: "montant", valeur: 5000 }, 2000), 2000);
  assert.equal(tar.calculerRemise({ type: "pourcentage", valeur: 90 }, 0), 0);
});

test("totaux : total = produits - remise + port, franco sur net", () => {
  const t = tar.calculerTotaux({
    sousTotalCents: 5500,
    reglages: { fraisPortCents: 490, francoSeuilCents: 5000 },
    promo: { type: "pourcentage", valeur: 10 },
  });
  assert.equal(t.remiseCents, 550);
  assert.equal(t.produitsNetsCents, 4950);
  // 49,50 € net < seuil 50 € : le port redevient dû.
  assert.equal(t.fraisPortCents, 490);
  assert.equal(t.totalCents, 5440);
  assert.equal(t.manquePourFrancoCents, 50);
});

test("validation promo et livraison", () => {
  assert.equal(promoSchema.safeParse({ code: "ok-10", type: "pourcentage", valeur: "10" }).success, true);
  assert.equal(promoSchema.safeParse({ code: "x", type: "pourcentage", valeur: "10" }).success, false);
  assert.equal(promoSchema.safeParse({ code: "ABC", type: "pourcentage", valeur: "95" }).success, false);
  assert.equal(promoSchema.safeParse({ code: "ABC", type: "montant", valeur: "0" }).success, false);
  const montant = promoSchema.parse({ code: "abc", type: "montant", valeur: "5,50" });
  assert.equal(montant.code, "ABC");
  assert.equal(montant.valeur, 550);
  const liv = livraisonSchema.parse({ fraisPort: "4,90", francoSeuil: "50", delaiExpeditionJours: "2", politiqueRetours: "" });
  assert.equal(liv.fraisPort, 490);
  assert.equal(liv.francoSeuil, 5000);
  assert.equal(livraisonSchema.safeParse({ fraisPort: "-1", francoSeuil: "", delaiExpeditionJours: "2" }).success, false);
});

/* ---------- Commandes complètes ---------- */

test("commande avec port : total inclut livraison, commission hors port", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 1 }],
    commissionPct: 10,
  });
  assert.equal(order.fraisPortCents, 490);
  assert.equal(order.remiseCents, 0);
  assert.equal(order.totalCents, 2490);
  // 10 % de 20 € produits, pas des 24,90 € avec port.
  assert.equal(order.commissionCents, 200);
});

test("commande franco : port offert au-delà du seuil", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 3 }],
  });
  assert.equal(order.fraisPortCents, 0);
  assert.equal(order.totalCents, 6000);
});

test("commande avec code promo : remise figée, utilisations incrémentée", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 2 }],
    codePromo: "bienvenue10",
    commissionPct: 10,
  });
  assert.equal(order.codePromo, "BIENVENUE10");
  assert.equal(order.remiseCents, 400);
  assert.equal(order.fraisPortCents, 490); // 36 € net < 50 €
  assert.equal(order.totalCents, 4090);
  assert.equal(order.commissionCents, 360); // 10 % de 36 € nets
  const promo = await prisma.promoCode.findFirst({
    where: { shopId: shopA, code: "BIENVENUE10" },
  });
  assert.equal(promo!.utilisations, 1);
});

test("promo expiré, désactivé, autre boutique : refusés", async () => {
  for (const codePromo of ["EXPIRE", "DESACTIVE", "AUTREBOUTIQUE", "INCONNU"]) {
    await assert.rejects(
      cmd.creerCommande({
        clientId,
        shopId: shopA,
        lignes: [{ produitId: produitA, quantite: 1 }],
        modePaiement: "simulation",
        codePromo,
      }),
      cmd.ErreurCommande,
      codePromo,
    );
  }
});

test("quota promo : une seule utilisation, restitution si annulation", async () => {
  const premiere = await cmd.creerCommande({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 1 }],
    modePaiement: "stripe",
    codePromo: "UNIQUE",
  });
  await assert.rejects(
    cmd.creerCommande({
      clientId,
      shopId: shopA,
      lignes: [{ produitId: produitA, quantite: 1 }],
      modePaiement: "stripe",
      codePromo: "UNIQUE",
    }),
    /maximum d'utilisations/,
  );
  // Paiement échoué : l'utilisation est rendue, le code redevient utilisable.
  assert.equal(await cmd.annulerCommandeEnAttente(premiere.id, "echec_paiement"), true);
  assert.equal(await cmd.annulerCommandeEnAttente(premiere.id, "echec_paiement"), false);
  const promo = await prisma.promoCode.findFirst({
    where: { shopId: shopA, code: "UNIQUE" },
  });
  assert.equal(promo!.utilisations, 0);
  const seconde = await cmd.commandeSimulee({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 1 }],
    codePromo: "UNIQUE",
  });
  assert.equal(seconde.remiseCents, 1000);
});

test("expédition avec suivi : isolation boutique", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId: shopA,
    lignes: [{ produitId: produitA, quantite: 1 }],
  });
  // Un autre vendeur ne peut pas expédier cette commande.
  assert.equal(
    await cmd.expedierAvecSuivi(shopB, order.id, { numeroSuivi: "X", transporteur: "Y" }),
    false,
  );
  assert.equal(
    await cmd.expedierAvecSuivi(shopA, order.id, {
      numeroSuivi: "8R12345678901",
      transporteur: "Mondial Relay",
    }),
    true,
  );
  const relue = await prisma.order.findUnique({ where: { id: order.id } });
  assert.equal(relue!.statut, "expediee");
  assert.equal(relue!.numeroSuivi, "8R12345678901");
  assert.equal(relue!.transporteur, "Mondial Relay");
});

test("boutique sans réglage : port 0 par défaut (produit B)", async () => {
  const order = await cmd.commandeSimulee({
    clientId,
    shopId: shopB,
    lignes: [{ produitId: produitB, quantite: 2 }],
  });
  assert.equal(order.fraisPortCents, 0);
  assert.equal(order.totalCents, 2000);
});

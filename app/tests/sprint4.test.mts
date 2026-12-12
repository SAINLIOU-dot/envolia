/**
 * Tests Sprint 4 : statistiques, export isolé, plus vendues, avis,
 * favoris et messagerie client-vendeur (isolation stricte).
 * Base de test jetable requise. Lancer : npm run test:sprint4
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const cmd = await import("../src/lib/commandes");
const inter = await import("../src/lib/interactions");
const stats = await import("../src/lib/statistiques");
const exp = await import("../src/lib/export");

const suffixe = Date.now().toString(36);
let clientId: string, autreClientId: string;
let vendeurAId: string, vendeurBId: string;
let shopA: string, shopB: string, slugA: string;
let produitA: string, produitB: string;

async function creerUtilisateur(nom: string, vendeur: boolean) {
  return prisma.user.create({
    data: {
      email: `${nom}-${suffixe}@test.envolia`,
      passwordHash: await bcrypt.hash("motdepasse-test", 4),
      prenom: nom,
      role: vendeur ? "SELLER" : "CLIENT",
      ...(vendeur
        ? {
            shop: {
              create: {
                nom: `Boutique ${nom}`,
                slug: `boutique-${nom}-${suffixe}`,
                theme: { nom: "classique", couleur: "#2f6fed", blocs: [] },
              },
            },
          }
        : {}),
    },
    include: { shop: true },
  });
}

before(async () => {
  clientId = (await creerUtilisateur("client4", false)).id;
  autreClientId = (await creerUtilisateur("autre4", false)).id;
  const va = await creerUtilisateur("va4", true);
  const vb = await creerUtilisateur("vb4", true);
  vendeurAId = va.id;
  vendeurBId = vb.id;
  shopA = va.shop!.id;
  slugA = va.shop!.slug;
  shopB = vb.shop!.id;
  produitA = (
    await prisma.product.create({
      data: { shopId: shopA, nom: "Savon A", prixCents: 1000, stock: 20, publie: true, photos: [] },
    })
  ).id;
  produitB = (
    await prisma.product.create({
      data: { shopId: shopB, nom: "Miel B", prixCents: 2000, stock: 20, publie: true, photos: [] },
    })
  ).id;
  // Ventes réelles : A vend 3 + 2, B vend 1.
  await cmd.commandeSimulee({ clientId, shopId: shopA, lignes: [{ produitId: produitA, quantite: 3 }] });
  await cmd.commandeSimulee({ clientId: autreClientId, shopId: shopA, lignes: [{ produitId: produitA, quantite: 2 }] });
  await cmd.commandeSimulee({ clientId, shopId: shopB, lignes: [{ produitId: produitB, quantite: 1 }] });
});

after(async () => {
  const shops = [shopA, shopB];
  await prisma.message.deleteMany({ where: { conversation: { shopId: { in: shops } } } });
  await prisma.conversation.deleteMany({ where: { shopId: { in: shops } } });
  await prisma.review.deleteMany({ where: { shopId: { in: shops } } });
  await prisma.favorite.deleteMany({ where: { product: { shopId: { in: shops } } } });
  await prisma.orderItem.deleteMany({ where: { order: { shopId: { in: shops } } } });
  await prisma.order.deleteMany({ where: { shopId: { in: shops } } });
  await prisma.product.deleteMany({ where: { shopId: { in: shops } } });
  await prisma.shop.deleteMany({ where: { id: { in: shops } } });
  await prisma.user.deleteMany({ where: { email: { contains: suffixe } } });
  await prisma.$disconnect();
});

test("statistiques : CA, commandes, panier moyen de A uniquement", async () => {
  const s = await stats.statistiquesVendeur(shopA);
  assert.equal(s.caTotalCents, 5000); // 5 × 10 €
  assert.equal(s.ca30JoursCents, 5000);
  assert.equal(s.nbCommandes, 2);
  assert.equal(s.panierMoyenCents, 2500);
  assert.equal(s.produitsPublies, 1);
  assert.equal(s.produitsBrouillons, 0);
  assert.equal(s.commandesRecentes.length, 2);
  const sb = await stats.statistiquesVendeur(shopB);
  assert.equal(sb.caTotalCents, 2000);
});

test("export : A n'exporte que ses données, JSON et CSV cohérents", async () => {
  const donnees = await exp.donneesExport(shopA);
  assert.ok(donnees);
  assert.equal(donnees.boutique.id, shopA);
  assert.ok(donnees.produits.every((p) => p.shopId === shopA));
  assert.ok(!donnees.produits.some((p) => p.id === produitB));
  assert.ok(donnees.commandes.every((c) => c.shopId === shopA));
  assert.equal(donnees.commandes.length, 2);
  const csvP = exp.produitsCsv(donnees);
  assert.ok(csvP.includes("Savon A"));
  assert.ok(!csvP.includes("Miel B"));
  const csvC = exp.commandesCsv(donnees);
  assert.ok(csvC.includes("Savon A"));
  assert.ok(!csvC.includes("Miel B"));
  // Échappement CSV
  assert.equal(exp.champCsv('a;"b"'), '"a;""b"""');
});

test("plus vendues : classement par quantités réelles", async () => {
  const classement = await inter.produitsPlusVendus(8);
  const ids = classement.map((c) => c.produit.id);
  assert.ok(ids.indexOf(produitA) < ids.indexOf(produitB));
  assert.equal(classement.find((c) => c.produit.id === produitA)?.quantiteVendue, 5);
  assert.equal(classement.find((c) => c.produit.id === produitB)?.quantiteVendue, 1);
});

test("avis : dépôt, mise à jour unique, vendeur refusé sur sa boutique", async () => {
  await inter.deposerAvis({ authorId: clientId, productId: produitA, note: 5, commentaire: "Excellent" });
  await inter.deposerAvis({ authorId: clientId, productId: produitA, note: 4, commentaire: "Très bien" });
  const avis = await inter.avisProduit(produitA);
  assert.equal(avis.length, 1); // un seul avis par auteur et produit
  assert.equal(avis[0].note, 4);
  const note = await inter.noteMoyenneBoutique(shopA);
  assert.equal(note.moyenne, 4);
  assert.equal(note.nombre, 1);
  const noteB = await inter.noteMoyenneBoutique(shopB);
  assert.equal(noteB.moyenne, null); // aucun avis fictif
  await assert.rejects(
    inter.deposerAvis({ authorId: vendeurAId, productId: produitA, note: 5, commentaire: "" }),
    /propre boutique/,
  );
  await assert.rejects(
    inter.deposerAvis({ authorId: clientId, productId: produitA, note: 9, commentaire: "" }),
    /entre 1 et 5/,
  );
});

test("favoris : bascule isolée par client", async () => {
  assert.deepEqual(await inter.basculerFavori(clientId, produitA), { favori: true });
  assert.ok((await inter.favorisIds(clientId)).has(produitA));
  assert.ok(!(await inter.favorisIds(autreClientId)).has(produitA));
  assert.equal((await inter.listerFavoris(clientId)).length, 1);
  assert.equal((await inter.listerFavoris(autreClientId)).length, 0);
  assert.deepEqual(await inter.basculerFavori(clientId, produitA), { favori: false });
  assert.equal((await inter.listerFavoris(clientId)).length, 0);
});

test("messagerie : fil unique, isolation client/vendeur/tiers", async () => {
  const conv = await inter.ouvrirConversation(clientId, slugA);
  const conv2 = await inter.ouvrirConversation(clientId, slugA);
  assert.equal(conv.id, conv2.id); // un fil par client et boutique

  await inter.envoyerMessage(clientId, conv.id, "Bonjour, une question !");
  await inter.envoyerMessage(vendeurAId, conv.id, "Bonjour, je vous écoute.");

  // Participants OK, tiers et autre vendeur refusés (null = 404).
  assert.ok(await inter.conversationAccessible(clientId, conv.id));
  assert.ok(await inter.conversationAccessible(vendeurAId, conv.id));
  assert.equal(await inter.conversationAccessible(autreClientId, conv.id), null);
  assert.equal(await inter.conversationAccessible(vendeurBId, conv.id), null);
  await assert.rejects(
    inter.envoyerMessage(autreClientId, conv.id, "Intrusion"),
    /introuvable/,
  );
  await assert.rejects(
    inter.ouvrirConversation(vendeurAId, slugA),
    /propre boutique/,
  );

  // Non-lus : le client a 1 message du vendeur non lu, puis lu.
  const listeClient = await inter.conversationsClient(clientId);
  assert.equal(listeClient[0]._count.messages, 1);
  assert.equal(await inter.marquerMessagesLus(clientId, conv.id), 1);
  const listeVendeur = await inter.conversationsVendeur(shopA, vendeurAId);
  assert.equal(listeVendeur.length, 1);
  assert.equal((await inter.conversationsVendeur(shopB, vendeurBId)).length, 0);
});

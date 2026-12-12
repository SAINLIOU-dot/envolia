/**
 * Tests badge SIRET + import catalogue + conseils vendeur :
 * Luhn valide/invalide/La Poste, parsing CSV (guillemets, prix virgule,
 * BOM, CRLF), mapping Etsy, import isolé par boutique avec doublons et
 * rapport, conseils sur données fabriquées. Base de test jetable requise
 * pour la partie import en base.
 * Lancer : npm run test:badge-import-conseils
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const { siretValide, estSiretVerifie } = await import("../src/lib/siret");
const { devenirVendeurSchema, inscriptionSchema } = await import("../src/lib/validation");
const { analyserImport, parserCsv } = await import("../src/lib/import-catalogue");
const { apercuImport, importerProduits } = await import("../src/lib/importer");
const { genererConseils } = await import("../src/lib/conseils");

/* ---------- Badge SIRET ---------- */

test("SIRET : Luhn valide accepté, clé fausse refusée", () => {
  assert.equal(siretValide("73282932000074"), true);
  assert.equal(siretValide("732 829 320 00074"), true); // espaces tolérés
  assert.equal(siretValide("73282932000075"), false); // clé de contrôle fausse
  assert.equal(siretValide("12345678901234"), false);
  assert.equal(siretValide("12345"), false);
  assert.equal(siretValide(""), false);
  assert.equal(siretValide(null), false);
});

test("SIRET : cas La Poste (somme multiple de 5, hors Luhn)", () => {
  assert.equal(siretValide("35600000000001"), true); // somme 15, Luhn faux
  assert.equal(siretValide("35600000000002"), false); // somme 16
});

test("badge : flag enregistré OU recalcul à la volée pour l'existant", () => {
  assert.equal(estSiretVerifie({ siret: "73282932000074", siretVerifie: false }), true);
  assert.equal(estSiretVerifie({ siret: null, siretVerifie: true }), true);
  assert.equal(estSiretVerifie({ siret: "12345678901234", siretVerifie: false }), false);
  assert.equal(estSiretVerifie({ siret: null, siretVerifie: false }), false);
});

test("validation : inscription et bascule refusent un SIRET inventé", () => {
  const base = {
    prenom: "Awa",
    nom: "Test",
    email: "awa@test.envolia",
    motDePasse: "motdepasse1",
    confirmation: "motdepasse1",
    profil: "vendeur",
    boutique: "Atelier Awa",
  };
  assert.equal(inscriptionSchema.safeParse({ ...base, siret: "73282932000074" }).success, true);
  assert.equal(inscriptionSchema.safeParse({ ...base, siret: "12345678901234" }).success, false);
  assert.equal(
    devenirVendeurSchema.safeParse({ boutique: "Atelier", siret: "35600000000001" }).success,
    true,
  );
  assert.equal(
    devenirVendeurSchema.safeParse({ boutique: "Atelier", siret: "99999999999999" }).success,
    false,
  );
});

/* ---------- Parsing et mapping ---------- */

test("CSV : guillemets, échappements, CRLF, BOM, point-virgule", () => {
  const texte =
    "﻿nom;description;prix;stock;categorie;photo_url\r\n" +
    '"Savon; au miel";"Dit ""fait main""\nsur deux lignes";8,50;20;Savons;https://exemple.fr/s.jpg\r\n' +
    "Bougie;Parfum figue;14.90;3;Maison;\r\n";
  const cellules = parserCsv(texte);
  assert.equal(cellules.length, 3);
  assert.equal(cellules[1][0], "Savon; au miel");
  assert.match(cellules[1][1], /Dit "fait main"/);

  const analyse = analyserImport(texte, "envolia");
  assert.equal(analyse.erreurGlobale, undefined);
  assert.equal(analyse.lignes.length, 2);
  assert.equal(analyse.lignes[0].prixCents, 850); // prix virgule
  assert.equal(analyse.lignes[0].stock, 20);
  assert.equal(analyse.lignes[0].photoUrl, "https://exemple.fr/s.jpg");
  assert.deepEqual(analyse.lignes[0].erreurs, []);
  assert.equal(analyse.lignes[1].prixCents, 1490); // prix point
});

test("CSV Envolia virgule : prix point, erreurs ligne par ligne", () => {
  const texte = [
    "nom,description,prix,stock,categorie,photo_url",
    "Miel,Pot 250 g,12.50,10,Épicerie,",
    ",Sans nom,5,2,,",
    "Prix cassé,,abc,2,,",
    "Photo http,,5,2,,http://exemple.fr/x.jpg",
    "Stock négatif,,5,-3,,",
  ].join("\n");
  const analyse = analyserImport(texte, "envolia");
  assert.equal(analyse.lignes[0].prixCents, 1250);
  assert.deepEqual(analyse.lignes[0].erreurs, []);
  assert.ok(analyse.lignes[1].erreurs.length > 0); // nom manquant
  assert.match(analyse.lignes[2].erreurs.join(" "), /Prix illisible/);
  assert.match(analyse.lignes[3].erreurs.join(" "), /https/);
  assert.ok(analyse.lignes[4].erreurs.length > 0); // stock négatif
});

test("CSV : colonnes introuvables et trop de lignes = erreur globale", () => {
  assert.match(analyserImport("a;b\n1;2", "envolia").erreurGlobale ?? "", /Colonnes/);
  assert.match(analyserImport("", "envolia").erreurGlobale ?? "", /vide/);
  const gros = "nom;prix\n" + Array.from({ length: 501 }, (_, i) => `Produit ${i};5`).join("\n");
  assert.match(analyserImport(gros, "envolia").erreurGlobale ?? "", /500/);
});

test("Etsy : mapping TITLE/PRICE/QUANTITY/IMAGE1, tag en catégorie", () => {
  const texte = [
    "TITLE,DESCRIPTION,PRICE,CURRENCY_CODE,QUANTITY,TAGS,MATERIALS,IMAGE1,IMAGE2",
    '"Collier perles, fait main","Perles de verre, fermoir argent",39.00,EUR,4,"bijoux, collier, perles","verre, argent",https://i.etsystatic.com/1.jpg,https://i.etsystatic.com/2.jpg',
  ].join("\n");
  const analyse = analyserImport(texte, "etsy");
  assert.equal(analyse.erreurGlobale, undefined);
  const ligne = analyse.lignes[0];
  assert.equal(ligne.nom, "Collier perles, fait main");
  assert.equal(ligne.prixCents, 3900);
  assert.equal(ligne.stock, 4);
  assert.equal(ligne.categorie, "bijoux");
  assert.equal(ligne.photoUrl, "https://i.etsystatic.com/1.jpg");
  assert.deepEqual(ligne.erreurs, []);
  // Un fichier Envolia passé en format Etsy sans TITLE/PRICE est refusé.
  assert.match(analyserImport("a;b\n1;2", "etsy").erreurGlobale ?? "", /Etsy/);
});

/* ---------- Import en base : isolation, doublons, rapport ---------- */

const suffixe = Date.now().toString(36);
let shopA: string, shopB: string;

async function creerVendeur(nom: string) {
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
        },
      },
    },
    include: { shop: true },
  });
  return u.shop!.id;
}

before(async () => {
  shopA = await creerVendeur("impa");
  shopB = await creerVendeur("impb");
  await prisma.product.create({
    data: { shopId: shopA, nom: "Savon au miel", prixCents: 850, stock: 5, publie: true, photos: [] },
  });
});

after(async () => {
  await prisma.$disconnect();
});

const FICHIER =
  "nom;description;prix;stock;categorie;photo_url\n" +
  "Savon au miel;Doublon exact;8,50;5;Savons;\n" + // doublon boutique A
  "Bougie figue;Bougie soja;14,90;12;Maison;https://exemple.fr/b.jpg\n" +
  "bougie  figue;Doublon fichier;14,90;1;Maison;\n" + // doublon dans le fichier
  "Cassé;;pas-un-prix;1;;\n";

test("aperçu : doublons signalés sans rien écrire", async () => {
  const apercu = await apercuImport(shopA, FICHIER, "envolia");
  assert.match(apercu.lignes[0].avertissements.join(" "), /Doublon/);
  assert.match(apercu.lignes[2].avertissements.join(" "), /Doublon/);
  assert.equal(await prisma.product.count({ where: { shopId: shopA } }), 1);
});

test("import : brouillon par défaut, rapport exact, isolation boutique", async () => {
  const rapport = await importerProduits(shopA, FICHIER, "envolia", false);
  assert.equal(rapport.importes, 1);
  assert.equal(rapport.ignores.length, 3);
  const produitsA = await prisma.product.findMany({ where: { shopId: shopA } });
  const bougie = produitsA.find((p) => p.nom === "Bougie figue");
  assert.ok(bougie);
  assert.equal(bougie.publie, false); // brouillon par défaut
  assert.equal(bougie.prixCents, 1490);
  assert.deepEqual(bougie.photos, ["https://exemple.fr/b.jpg"]);
  // Rien n'a fui dans l'autre boutique.
  assert.equal(await prisma.product.count({ where: { shopId: shopB } }), 0);

  // Même fichier dans la boutique B : « Savon au miel » n'y est pas un
  // doublon (isolation), publication directe demandée.
  const rapportB = await importerProduits(shopB, FICHIER, "envolia", true);
  assert.equal(rapportB.importes, 2);
  const produitsB = await prisma.product.findMany({ where: { shopId: shopB } });
  assert.ok(produitsB.every((p) => p.publie));
});

/* ---------- Conseils vendeur ---------- */

const produitOk = {
  nom: "Savon",
  publie: true,
  photos: ["https://exemple.fr/s.jpg"],
  description: "Savon artisanal au miel d'acacia, fabriqué à la main en France, pain de 100 grammes, surgraissé.",
  stock: 10,
  createdAt: new Date(),
};

function entreeBase() {
  return {
    slug: "atelier-test",
    fraisPortCents: 490,
    francoSeuilCents: 5000,
    politiqueRetours: "Retours sous 14 jours.",
    theme: { blocs: [{ id: "b1", type: "banniere", titre: "Savons de l'atelier" }] },
    produits: [produitOk],
    codePromoActif: true,
    messagesNonLus: 0,
    avisNegatifsRecents: 0,
    commandesPayees: 3,
  };
}

test("conseils : boutique complète = aucun conseil", () => {
  assert.deepEqual(genererConseils(entreeBase()), []);
});

test("conseils : priorités, liens et plafond de 6", () => {
  const conseils = genererConseils({
    ...entreeBase(),
    fraisPortCents: 0,
    francoSeuilCents: null,
    politiqueRetours: null,
    theme: {},
    produits: [
      { ...produitOk, photos: [], description: "court", stock: 1 },
      {
        nom: "Vieux brouillon",
        publie: false,
        photos: [],
        description: null,
        stock: 0,
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      },
    ],
    codePromoActif: false,
    messagesNonLus: 2,
    avisNegatifsRecents: 1,
    commandesPayees: 0,
  });
  assert.equal(conseils.length, 6); // plafond
  assert.equal(conseils[0].id, "messages-non-lus"); // priorité max d'abord
  const ids = conseils.map((c) => c.id);
  assert.ok(ids.includes("stock-faible"));
  assert.ok(ids.includes("sans-photo"));
  assert.ok(ids.includes("brouillons"));
  for (const c of conseils) {
    assert.ok(c.lien.startsWith("/"), c.lien);
    assert.ok(c.titre.length > 0 && c.explication.length > 0);
  }
  // Tri décroissant par priorité.
  const priorites = conseils.map((c) => c.priorite);
  assert.deepEqual(priorites, [...priorites].sort((a, b) => b - a));
});

test("conseils : aucun produit publié, première vente", () => {
  const vide = genererConseils({ ...entreeBase(), produits: [], commandesPayees: 0 });
  assert.equal(vide[0].id, "aucun-produit");
  assert.equal(vide[0].lien, "/dashboard/produits/importer");

  const brouillonsSeuls = genererConseils({
    ...entreeBase(),
    produits: [{ ...produitOk, publie: false }],
    commandesPayees: 0,
  });
  assert.equal(brouillonsSeuls[0].id, "aucun-publie");

  const attente = genererConseils({ ...entreeBase(), commandesPayees: 0 });
  assert.deepEqual(attente.map((c) => c.id), ["premiere-vente"]);
  assert.match(attente[0].explication, /atelier-test/);
});

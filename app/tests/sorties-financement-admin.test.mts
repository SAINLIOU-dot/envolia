/**
 * Tests sorties vendeur + simulateur financement + admin minimal :
 * exports Shopify/WooCommerce (colonnes, variantes, échappement,
 * images https seulement), demandes de sortie isolées par boutique,
 * seuils/plafonds/simulation du financement (pur), refus non-admin et
 * activation de domaine. Base de test jetable requise.
 * Lancer : npm run test:sorties-financement-admin
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL requis (base de test jetable).");
}

const { prisma } = await import("../src/lib/prisma");
const exp = await import("../src/lib/export");
const sorties = await import("../src/lib/sorties");
const fin = await import("../src/lib/financement");
const admin = await import("../src/lib/admin");

const suffixe = Date.now().toString(36);
let shopA: string;
let shopB: string;
let domaineId: string;

before(async () => {
  const mk = async (nom: string, slug: string) => {
    const user = await prisma.user.create({
      data: {
        email: `${slug}-${suffixe}@test.envolia`,
        passwordHash: await bcrypt.hash("motdepasse-test", 4),
        role: "SELLER",
        shop: {
          create: {
            nom,
            slug: `${slug}-${suffixe}`,
            siret: "12345678901234",
            siretVerifie: true,
            theme: { nom: "classique", couleur: "#2f6fed" },
          },
        },
      },
      include: { shop: true },
    });
    return user.shop!.id;
  };
  shopA = await mk("Atelier A", "atelier-a");
  shopB = await mk("Atelier B", "atelier-b");

  await prisma.product.create({
    data: {
      shopId: shopA,
      nom: 'Savon "Miel", doux; édition',
      description: "Fait main.\n\nSans <script>alert(1)</script>",
      prixCents: 1200,
      stock: 7,
      categorie: "Beauté",
      photos: [
        "https://exemple.fr/savon.jpg",
        "data:image/jpeg;base64,AAAA",
        "https://exemple.fr/savon-2.jpg",
      ],
      publie: true,
      typeVariante: "Parfum",
      variants: {
        create: [
          { nom: "Miel", prixDiffCents: 0, prixCents: 1200, stock: 4 },
          { nom: "Lavande", prixDiffCents: 150, prixCents: 1350, stock: 3 },
        ],
      },
    },
  });
  await prisma.product.create({
    data: {
      shopId: shopA,
      nom: "Bougie brouillon",
      prixCents: 2000,
      stock: 0,
      photos: [],
      publie: false,
    },
  });
  await prisma.product.create({
    data: {
      shopId: shopB,
      nom: "Produit secret B",
      prixCents: 999,
      stock: 1,
      photos: [],
      publie: true,
    },
  });
  const domaine = await prisma.domain.create({
    data: {
      shopId: shopA,
      hostname: `www.atelier-a-${suffixe}.fr`,
      statut: "en_attente",
      verifie: false,
      tokenVerification: "envolia-verification=test",
    },
  });
  domaineId = domaine.id;
});

after(async () => {
  await prisma.$disconnect();
});

test("export Shopify : colonnes officielles, variantes en lignes, échappement", async () => {
  const donnees = await exp.donneesExport(shopA);
  assert.ok(donnees);
  const csv = exp.produitsShopifyCsv(donnees);
  const lignes = csv.trim().split("\r\n");
  assert.equal(lignes[0], exp.ENTETES_SHOPIFY.join(","));
  // 2 variantes + 1 image supplémentaire + 1 produit simple
  assert.equal(lignes.length, 1 + 2 + 1 + 1);
  assert.ok(csv.includes('"Savon ""Miel"", doux; édition"'), "échappement RFC 4180");
  assert.ok(csv.includes("Parfum,Miel"), "option variante");
  assert.ok(csv.includes("13.50"), "prix variante avec différentiel, point décimal");
  assert.ok(csv.includes("https://exemple.fr/savon.jpg"));
  assert.ok(csv.includes("https://exemple.fr/savon-2.jpg"), "image supplémentaire");
  assert.ok(!csv.includes("data:image"), "data URL exclues");
  assert.ok(!csv.includes("<script>"), "description HTML échappée");
  assert.ok(csv.includes(",draft"), "brouillon en draft");
  assert.ok(!csv.includes("Produit secret B"), "isolation boutique");
});

test("export WooCommerce : simple, variable et variations, parent", async () => {
  const donnees = await exp.donneesExport(shopA);
  assert.ok(donnees);
  const csv = exp.produitsWoocommerceCsv(donnees);
  const lignes = csv.trim().split("\r\n");
  assert.equal(lignes[0], exp.ENTETES_WOOCOMMERCE.join(","));
  assert.ok(lignes.some((l) => l.startsWith("variable,")));
  assert.equal(lignes.filter((l) => l.startsWith("variation,")).length, 2);
  assert.ok(lignes.some((l) => l.startsWith("simple,")));
  assert.ok(csv.includes("12.00") && csv.includes("13.50"));
  assert.ok(csv.includes('"https://exemple.fr/savon.jpg, https://exemple.fr/savon-2.jpg"'));
  assert.ok(!csv.includes("data:image"));
  assert.ok(!csv.includes("Produit secret B"), "isolation boutique");
});

test("demandes de sortie : création, isolation, annulation propre", async () => {
  const demande = await sorties.creerDemandeSortie(
    shopA,
    "DELOCALISATION",
    "Je teste Shopify le mois prochain",
  );
  assert.equal(demande.status, "DEMANDEE");
  assert.equal(demande.message, "Je teste Shopify le mois prochain");
  assert.equal((await sorties.listerDemandesSortie(shopA)).length, 1);
  assert.equal((await sorties.listerDemandesSortie(shopB)).length, 0);
  // B ne peut pas annuler la demande de A.
  assert.equal(await sorties.annulerDemandeSortie(shopB, demande.id), false);
  assert.equal(await sorties.annulerDemandeSortie(shopA, demande.id), true);
  await assert.rejects(
    () => sorties.creerDemandeSortie(shopA, "FUITE"),
    /inconnue/,
  );
});

const eligibleBase = {
  ca30JoursCents: 120_000,
  ca90JoursCents: 330_000, // 1 100 €/mois
  ca180JoursCents: 600_000,
  nbCommandesPayees: 45,
  moisActivite: 8,
  moisAvecVentes: 6,
  noteMoyenne: 4.8,
  nbAvis: 12,
};

test("financement : éligible, plafond = 1 mois de CA borné 500-2000 €", () => {
  const e = fin.evaluerEligibilite(eligibleBase);
  assert.equal(e.eligible, true);
  assert.equal(e.score, 100);
  assert.equal(e.montantMaxCents, 110_000);
  // CA énorme : plafond pilote 2 000 €.
  const gros = fin.evaluerEligibilite({
    ...eligibleBase,
    ca90JoursCents: 3_000_000,
  });
  assert.equal(gros.montantMaxCents, 200_000);
  // Arrondi à la cinquantaine inférieure.
  const arrondi = fin.evaluerEligibilite({
    ...eligibleBase,
    ca90JoursCents: 337_500, // 1 125 €/mois
  });
  assert.equal(arrondi.montantMaxCents, 110_000);
});

test("financement : seuils bloquants un par un", () => {
  const jeune = fin.evaluerEligibilite({
    ...eligibleBase,
    moisActivite: 2,
    nbCommandesPayees: 5,
  });
  assert.equal(jeune.eligible, false);
  assert.equal(jeune.montantMaxCents, 0);
  assert.equal(jeune.criteres.find((c) => c.id === "anciennete")?.ok, false);
  // 30 commandes compensent l'ancienneté.
  assert.equal(
    fin.evaluerEligibilite({ ...eligibleBase, moisActivite: 2 }).eligible,
    true,
  );
  const petitCa = fin.evaluerEligibilite({
    ...eligibleBase,
    ca90JoursCents: 90_000, // 300 €/mois
  });
  assert.equal(petitCa.eligible, false);
  assert.equal(petitCa.criteres.find((c) => c.id === "ca-mensuel")?.ok, false);
  const irregulier = fin.evaluerEligibilite({
    ...eligibleBase,
    moisAvecVentes: 1,
  });
  assert.equal(irregulier.eligible, false);
  const malNote = fin.evaluerEligibilite({ ...eligibleBase, noteMoyenne: 3.2 });
  assert.equal(malNote.eligible, false);
  // Sans avis : pas bloquant.
  assert.equal(
    fin.evaluerEligibilite({ ...eligibleBase, noteMoyenne: null, nbAvis: 0 })
      .eligible,
    true,
  );
});

test("financement : simulation cap 1,3x, durée, long-stop 36 mois", () => {
  const sim = fin.simulerFinancement({
    montantCents: 100_000,
    remboursementPct: 5,
    caMensuelCents: 110_000,
  });
  assert.equal(sim.capCents, 130_000);
  assert.equal(sim.remboursementMensuelCents, 5_500);
  assert.equal(sim.dureeEstimeeMois, 24);
  assert.equal(sim.capAtteintDansDelai, true);
  assert.equal(sim.lignes.at(-1)?.cumuleCents, 130_000);
  assert.equal(sim.lignes.at(-1)?.resteCents, 0);
  // CA trop faible : reste après 36 mois, pas de dette éternelle.
  const lent = fin.simulerFinancement({
    montantCents: 200_000,
    remboursementPct: 3,
    caMensuelCents: 50_000,
  });
  assert.equal(lent.capAtteintDansDelai, false);
  assert.equal(lent.lignes.length, 36);
  assert.ok(lent.resteApresLongStopCents > 0);
  // % borné 3-10.
  assert.equal(
    fin.simulerFinancement({ montantCents: 50_000, remboursementPct: 50, caMensuelCents: 100_000 })
      .remboursementPct,
    10,
  );
});

test("admin : refus non-admin partout, e-mails masqués", async () => {
  for (const role of ["CLIENT", "SELLER", null, undefined]) {
    await assert.rejects(() => admin.vuePlateforme(role), /administrateurs/);
    await assert.rejects(() => admin.listerBoutiquesAdmin(role), /administrateurs/);
    await assert.rejects(
      () => admin.activerDomaineAdmin(role, domaineId),
      /administrateurs/,
    );
    await assert.rejects(
      () => admin.changerStatutSortieAdmin(role, "x", "EN_COURS"),
      /administrateurs/,
    );
  }
  assert.equal(admin.masquerEmail("marie.dupont@exemple.fr"), "ma***@exemple.fr");
  const boutiques = await admin.listerBoutiquesAdmin("ADMIN");
  const a = boutiques.find((b) => b.id === shopA);
  assert.ok(a);
  assert.ok(a.owner.email.includes("***@"));
  assert.equal(a.siretVerifie, true);
});

test("admin : activation puis désactivation de domaine, statut de sortie", async () => {
  const actif = await admin.activerDomaineAdmin("ADMIN", domaineId);
  assert.equal(actif.statut, "actif");
  assert.equal(actif.verifie, true);
  const attente = await admin.desactiverDomaineAdmin("ADMIN", domaineId);
  assert.equal(attente.statut, "en_attente");
  assert.equal(attente.verifie, false);

  const demande = await sorties.creerDemandeSortie(shopB, "DUPLICATA", null);
  const enCours = await admin.changerStatutSortieAdmin(
    "ADMIN",
    demande.id,
    "EN_COURS",
  );
  assert.equal(enCours.status, "EN_COURS");
  await assert.rejects(
    () => admin.changerStatutSortieAdmin("ADMIN", demande.id, "SUPPRIMEE"),
    /inconnu/,
  );
  const vue = await admin.vuePlateforme("ADMIN");
  assert.ok(vue.nbBoutiques >= 2);
  assert.ok(vue.sortiesEnAttente >= 1);
});

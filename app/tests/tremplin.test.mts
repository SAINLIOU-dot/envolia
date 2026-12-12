import assert from "node:assert/strict";
import test from "node:test";
import {
  DEJA_REEL,
  EN_PREPARATION,
  ETAPES_PARCOURS,
  PORTES_SORTIE,
  PRIX_EXEMPLE_CENTS,
  exempleCommission,
  formatEuros,
  formatPct,
} from "../src/lib/tremplin.ts";

test("exemple commission : vente 45 €, 8 % marketplace / 4 % directe", () => {
  const exemple = exempleCommission({ marketplacePct: 8, directPct: 4 });
  assert.equal(exemple.prixCents, PRIX_EXEMPLE_CENTS);
  assert.equal(exemple.prixCents, 4500);
  assert.equal(exemple.marketplace.commissionCents, 360);
  assert.equal(exemple.marketplace.vendeurCents, 4140);
  assert.equal(exemple.directe.commissionCents, 180);
  assert.equal(exemple.directe.vendeurCents, 4320);
  // Amener son propre client fait garder 1,80 € de plus sur cette vente.
  assert.equal(exemple.gainDirectCents, 180);
});

test("exemple commission : suit les taux fournis, prix borné", () => {
  const autre = exempleCommission({ marketplacePct: 10, directPct: 5 }, 10_000);
  assert.equal(autre.marketplace.vendeurCents, 9_000);
  assert.equal(autre.directe.vendeurCents, 9_500);
  assert.equal(autre.gainDirectCents, 500);

  const negatif = exempleCommission({ marketplacePct: 8, directPct: 4 }, -100);
  assert.equal(negatif.prixCents, 0);
  assert.equal(negatif.marketplace.vendeurCents, 0);
  assert.equal(negatif.directe.vendeurCents, 0);
});

test("formats français des montants et des taux", () => {
  assert.match(formatEuros(4140), /41,40/);
  assert.equal(formatPct(8), "8 %");
  assert.equal(formatPct(4.5), "4,5 %");
});

test("parcours : 4 étapes, liens vers de vraies pages internes", () => {
  assert.equal(ETAPES_PARCOURS.length, 4);
  const ids = new Set(ETAPES_PARCOURS.map((e) => e.id));
  assert.equal(ids.size, 4);
  for (const etape of ETAPES_PARCOURS) {
    assert.ok(etape.href.startsWith("/"), etape.href);
    assert.ok(etape.titre.length > 0);
    assert.ok(etape.texte.length > 0);
    assert.ok(etape.libelleLien.length > 0);
  }
  // La bascule conserve le compte : c'est le différenciateur, il est dit.
  const bascule = ETAPES_PARCOURS.find((e) => e.id === "basculer");
  assert.match(bascule?.texte ?? "", /même compte/);
  assert.match(bascule?.texte ?? "", /favoris/);
});

test("trois portes : complètes, limites dites sans détour", () => {
  assert.equal(PORTES_SORTIE.length, 3);
  assert.deepEqual(
    PORTES_SORTIE.map((p) => p.id),
    ["independance", "duplicata", "migration"],
  );
  for (const porte of PORTES_SORTIE) {
    assert.ok(porte.pourQui.length > 0, porte.id);
    assert.ok(porte.vousGardez.length >= 3, porte.id);
    assert.ok(porte.aSavoir.length > 0, porte.id);
  }
  const parId = Object.fromEntries(PORTES_SORTIE.map((p) => [p.id, p]));
  // Domaine : activation après vérification manuelle, pas instantanée.
  assert.match(parId.independance.aSavoir, /vérification manuelle/);
  assert.match(parId.duplicata.aSavoir, /vérification manuelle/);
  // Rien d'automatique, aucune suppression automatique.
  assert.match(parId.independance.aSavoir, /rien n'est fermé ni supprimé automatiquement/);
  assert.match(parId.migration.aSavoir, /aucune suppression n'est automatique/);
  // Migration : exports réels, mais avis et messagerie restent sur Envolia.
  assert.match(parId.migration.vousGardez.join(" "), /Shopify/);
  assert.match(parId.migration.vousGardez.join(" "), /WooCommerce/);
  assert.match(parId.migration.aSavoir, /avis et la messagerie restent sur Envolia/);
});

test("transparence : réel vs préparation, aucune promesse de financement", () => {
  assert.ok(DEJA_REEL.length >= 5);
  assert.ok(EN_PREPARATION.length >= 3);
  const preparation = EN_PREPARATION.join(" ");
  assert.match(preparation, /simulation/);
  assert.match(preparation, /ni une offre de crédit ni une promesse/);
  assert.match(preparation, /pas une offre disponible/);
  const reel = DEJA_REEL.join(" ");
  assert.match(reel, /simulateur/i);
  assert.match(reel, /QR code/);
});

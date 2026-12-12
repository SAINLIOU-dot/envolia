import assert from "node:assert/strict";
import test from "node:test";
import {
  BORNES_SIMULATEUR,
  calculerCommissionCents,
  simulerTarifs,
  tauxAffiches,
} from "../src/lib/tarifs.ts";

test("commission : calcul en centimes, arrondi, taux borné", () => {
  assert.equal(calculerCommissionCents(4500, 8), 360);
  assert.equal(calculerCommissionCents(4500, 4), 180);
  assert.equal(calculerCommissionCents(999, 8), 80); // 79,92 arrondi
  assert.equal(calculerCommissionCents(4500, 0), 0);
  assert.equal(calculerCommissionCents(0, 8), 0);
  assert.equal(calculerCommissionCents(-100, 8), 0);
  assert.equal(calculerCommissionCents(4500, 150), 4500); // taux plafonné à 100
  assert.equal(calculerCommissionCents(4500, Number.NaN), 0);
});

test("simulation étude : panier 45 €, 8 % marketplace, 4 % directe", () => {
  const marketplace = simulerTarifs({
    prixCents: 4500,
    commandesParMois: 20,
    source: "marketplace",
  });
  assert.equal(marketplace.tauxAppliquePct, 8);
  assert.equal(marketplace.commissionParVenteCents, 360);
  assert.equal(marketplace.vendeurParVenteCents, 4140);
  assert.equal(marketplace.caMoisCents, 90_000);
  assert.equal(marketplace.commissionMoisCents, 7_200);
  assert.equal(marketplace.vendeurMoisCents, 82_800);

  const directe = simulerTarifs({
    prixCents: 4500,
    commandesParMois: 20,
    source: "directe",
  });
  assert.equal(directe.tauxAppliquePct, 4);
  assert.equal(directe.commissionParVenteCents, 180);
  assert.equal(directe.vendeurParVenteCents, 4320);
});

test("comparaisons étude : Etsy ~5,72 €, pub externe ~12,47 €, Amazon 5,57 € sur 45 €", () => {
  const sim = simulerTarifs({
    prixCents: 4500,
    commandesParMois: 1,
    source: "marketplace",
  });
  const parId = Object.fromEntries(sim.comparaisons.map((c) => [c.id, c]));
  assert.equal(parId.envolia.fraisParVenteCents, 360);
  assert.equal(parId.etsy.fraisParVenteCents, 572);
  assert.equal(parId.etsy.vendeurParVenteCents, 3928);
  assert.equal(parId.etsy.tauxEffectifPct, 12.7);
  assert.equal(parId["etsy-pub"].fraisParVenteCents, 1247);
  assert.equal(parId["etsy-pub"].vendeurParVenteCents, 3253);
  assert.equal(parId.amazon.fraisParVenteCents, 557);
  assert.equal(parId.amazon.vendeurParVenteCents, 3943);
  // Envolia laisse plus au vendeur que les trois comparaisons.
  for (const id of ["etsy", "etsy-pub", "amazon"] as const) {
    assert.ok(parId.envolia.vendeurParVenteCents > parId[id].vendeurParVenteCents);
  }
});

test("simulation : bornes prix et commandes, taux testés modifiables", () => {
  const bas = simulerTarifs({
    prixCents: 100,
    commandesParMois: 0,
    source: "marketplace",
    tauxMarketplacePct: 5,
  });
  assert.equal(bas.prixCents, BORNES_SIMULATEUR.prixMinCents);
  assert.equal(bas.commandesParMois, BORNES_SIMULATEUR.commandesMin);
  assert.equal(bas.commissionParVenteCents, 25);

  const haut = simulerTarifs({
    prixCents: 999_999,
    commandesParMois: 10_000,
    source: "marketplace",
    tauxMarketplacePct: 12,
  });
  assert.equal(haut.prixCents, BORNES_SIMULATEUR.prixMaxCents);
  assert.equal(haut.commandesParMois, BORNES_SIMULATEUR.commandesMax);
  assert.equal(haut.commissionParVenteCents, 2400);
  assert.equal(haut.vendeurMoisCents, (20_000 - 2400) * 200);

  // Un taux en vigueur hors fourchette de test reste calculable tel quel.
  const horsFourchette = simulerTarifs({
    prixCents: 4500,
    commandesParMois: 10,
    source: "marketplace",
    tauxMarketplacePct: 3,
  });
  assert.equal(horsFourchette.tauxAppliquePct, 3);
  assert.equal(horsFourchette.commissionParVenteCents, 135);
});

test("taux affichés : grille envisagée sans env, taux en vigueur si COMMISSION_PCT réglée", () => {
  assert.deepEqual(tauxAffiches({}), {
    marketplacePct: 8,
    directPct: 4,
    enVigueur: false,
  });
  assert.deepEqual(tauxAffiches({ COMMISSION_PCT: "", COMMISSION_DIRECT_PCT: "2" }), {
    marketplacePct: 8,
    directPct: 4,
    enVigueur: false,
  });
  assert.deepEqual(tauxAffiches({ COMMISSION_PCT: "10" }), {
    marketplacePct: 10,
    directPct: 10, // repli sur le taux marketplace, comme commandes.ts
    enVigueur: true,
  });
  assert.deepEqual(
    tauxAffiches({ COMMISSION_PCT: "9,5", COMMISSION_DIRECT_PCT: "5" }),
    { marketplacePct: 9.5, directPct: 5, enVigueur: true },
  );
  assert.deepEqual(tauxAffiches({ COMMISSION_PCT: "abc" }), {
    marketplacePct: 8,
    directPct: 4,
    enVigueur: false,
  });
  assert.deepEqual(tauxAffiches({ COMMISSION_PCT: "0" }), {
    marketplacePct: 0,
    directPct: 0,
    enVigueur: true,
  });
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  callbackSur,
  lienDevenirVendeur,
  roleApresConversion,
  slugLibre,
} from "../src/lib/conversion-vendeur.ts";
import {
  calculerCommission,
  doitDecrementerStock,
  doitRestocker,
  libelleSourceCommande,
  tauxCommissionDirectPct,
  tauxCommissionPct,
  tauxCommissionPourSource,
} from "../src/lib/commandes-pur.ts";
import { calculerTotaux } from "../src/lib/tarification.ts";
import { devenirVendeurSchema, slugify } from "../src/lib/validation.ts";

test("conversion vendeur : rôle, slug unique, lien selon connexion", () => {
  assert.equal(roleApresConversion("CLIENT"), "SELLER");
  assert.equal(roleApresConversion("ADMIN"), "ADMIN");
  assert.equal(roleApresConversion("SELLER"), "SELLER");
  assert.equal(slugify("Atelier Lumière !"), "atelier-lumiere");
  assert.equal(slugLibre("sns", []), "sns");
  assert.equal(slugLibre("sns", ["sns"]), "sns-2");
  assert.equal(slugLibre("sns", ["sns", "sns-2", "sns-4"]), "sns-3");
  assert.equal(lienDevenirVendeur(true), "/dashboard/devenir-vendeur");
  assert.equal(lienDevenirVendeur(false), "/inscription");
});

test("conversion vendeur : SIRET Luhn exigé, nom requis", () => {
  assert.equal(
    devenirVendeurSchema.safeParse({ boutique: "Test", siret: "73282932000074" }).success,
    true,
  );
  assert.equal(
    devenirVendeurSchema.safeParse({ boutique: "Test", siret: "12345678901234" }).success,
    false,
  );
  assert.equal(
    devenirVendeurSchema.safeParse({ boutique: "  ", siret: "73282932000074" }).success,
    false,
  );
});

test("callbackUrl : interne seulement", () => {
  assert.equal(callbackSur("/dashboard/devenir-vendeur"), "/dashboard/devenir-vendeur");
  assert.equal(callbackSur("https://exemple.fr"), "/dashboard");
  assert.equal(callbackSur("//exemple.fr"), "/dashboard");
  assert.equal(callbackSur(undefined), "/dashboard");
});

test("stock : simulation isolée, réel décrémenté, restock seulement si décrémenté", () => {
  assert.equal(doitDecrementerStock({ modePaiement: "simulation" }), false);
  assert.equal(doitDecrementerStock({ simulee: true }), false);
  assert.equal(doitDecrementerStock({ modePaiement: "stripe" }), true);
  assert.equal(doitRestocker({ modePaiement: "simulation", statut: "payee_simulee" }), false);
  assert.equal(doitRestocker({ modePaiement: "stripe", statut: "payee" }), true);
  assert.equal(doitRestocker({ modePaiement: "stripe", statut: "expediee" }), true);
  assert.equal(doitRestocker({ modePaiement: "stripe", statut: "en_attente" }), false);
  assert.equal(doitRestocker({ modePaiement: "stripe", statut: "livree" }), false);
});

test("commission : grille décidée en repli, env prioritaire, jamais sur le port", () => {
  assert.equal(tauxCommissionPct({}), 8);
  assert.equal(tauxCommissionDirectPct({}), 4);
  assert.equal(tauxCommissionPct({ COMMISSION_PCT: "10" }), 10);
  assert.equal(tauxCommissionDirectPct({ COMMISSION_DIRECT_PCT: "2,5" }), 2.5);
  assert.equal(tauxCommissionPourSource("MARKETPLACE", {}), 8);
  assert.equal(tauxCommissionPourSource("DIRECT", {}), 4);
  assert.equal(tauxCommissionPourSource("DOMAINE", {}), 4);
  // Commande de 5 € marketplace : 0,40 €, plus jamais 0 € par défaut.
  assert.equal(calculerCommission(500, tauxCommissionPourSource("MARKETPLACE", {})), 40);
  // Après remise, hors port : 100 € - 10 % promo = 90 € nets, port 4,90 € exclu.
  const totaux = calculerTotaux({
    sousTotalCents: 10_000,
    reglages: { fraisPortCents: 490, francoSeuilCents: null },
    promo: { type: "pourcentage", valeur: 10 },
  });
  assert.equal(totaux.produitsNetsCents, 9_000);
  assert.equal(totaux.fraisPortCents, 490);
  assert.equal(calculerCommission(totaux.produitsNetsCents, 8), 720);
});

test("source d'achat : libellés français", () => {
  assert.equal(libelleSourceCommande("MARKETPLACE"), "Marketplace Envolia");
  assert.equal(libelleSourceCommande("DIRECT"), "Lien du vendeur");
  assert.equal(libelleSourceCommande("DOMAINE"), "Domaine du vendeur");
});

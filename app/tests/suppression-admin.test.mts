import { test } from "node:test";
import assert from "node:assert/strict";
import {
  verifierSuppressionCommande,
  verifierSuppressionUtilisateur,
} from "../src/lib/admin.ts";

const base = {
  adminId: "admin-1",
  cibleId: "test-1",
  roleCible: "SELLER",
  nbCommandesReelles: 0,
  nbContratsFinancement: 0,
  nbJournauxAdmin: 0,
  stripeActif: false,
};

test("suppression compte : compte de test sans activité réelle, permis", () => {
  assert.equal(verifierSuppressionUtilisateur(base), null);
  assert.equal(
    verifierSuppressionUtilisateur({ ...base, roleCible: "CLIENT" }),
    null,
  );
});

test("suppression compte : soi-même et ADMIN refusés", () => {
  assert.match(
    verifierSuppressionUtilisateur({ ...base, cibleId: "admin-1" }) ?? "",
    /propre compte/,
  );
  assert.match(
    verifierSuppressionUtilisateur({ ...base, roleCible: "ADMIN" }) ?? "",
    /administrateur/,
  );
});

test("suppression compte : activité réelle protégée", () => {
  assert.match(
    verifierSuppressionUtilisateur({ ...base, nbCommandesReelles: 1 }) ?? "",
    /commandes réelles/,
  );
  assert.match(
    verifierSuppressionUtilisateur({ ...base, nbContratsFinancement: 1 }) ??
      "",
    /financement/,
  );
  assert.match(
    verifierSuppressionUtilisateur({ ...base, nbJournauxAdmin: 2 }) ?? "",
    /journal d'audit/,
  );
  assert.match(
    verifierSuppressionUtilisateur({ ...base, stripeActif: true }) ?? "",
    /Stripe/,
  );
});

test("suppression commande : simulation seulement", () => {
  assert.equal(verifierSuppressionCommande("simulation"), null);
  assert.match(verifierSuppressionCommande("stripe") ?? "", /simulation/);
});

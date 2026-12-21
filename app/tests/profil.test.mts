import assert from "node:assert/strict";
import test from "node:test";
import { initiales, libelleRole, membreDepuis, nomAffiche } from "../src/lib/profil.ts";
import { motDePasseSchema, profilSchema } from "../src/lib/validation.ts";

test("profil : nom affiché et initiales d'avatar", () => {
  assert.equal(nomAffiche("Saliou", "Saidou", "s@exemple.fr"), "Saliou Saidou");
  assert.equal(nomAffiche(null, null, "atelier@exemple.fr"), "atelier");
  assert.equal(nomAffiche("  ", "", "a@b.fr"), "a");
  assert.equal(initiales("Saliou Saidou"), "SS");
  assert.equal(initiales("Atelier"), "A");
  assert.equal(initiales(""), "E");
});

test("profil : rôles et membre depuis", () => {
  assert.equal(libelleRole("SELLER"), "Vendeur");
  assert.equal(libelleRole("CLIENT"), "Client");
  assert.equal(libelleRole("ADMIN"), "Admin");
  assert.equal(libelleRole("AUTRE"), "AUTRE");
  assert.match(membreDepuis(new Date(2026, 11, 13)), /Membre depuis décembre 2026/);
});

test("profil : validation bio et photos (SVG refusé)", () => {
  const ok = profilSchema.safeParse({ prenom: "A", nom: "B", bio: "Bonjour", avatar: "", couverture: "" });
  assert.equal(ok.success, true);
  const bioLongue = profilSchema.safeParse({ prenom: "A", nom: "B", bio: "x".repeat(281) });
  assert.equal(bioLongue.success, false);
  const svg = profilSchema.safeParse({
    prenom: "A",
    nom: "B",
    avatar: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
  });
  assert.equal(svg.success, false);
});

test("profil : changement de mot de passe validé", () => {
  assert.equal(
    motDePasseSchema.safeParse({ actuel: "ancien123", nouveau: "nouveau123", confirmation: "nouveau123" }).success,
    true,
  );
  assert.equal(
    motDePasseSchema.safeParse({ actuel: "ancien123", nouveau: "court", confirmation: "court" }).success,
    false,
  );
  assert.equal(
    motDePasseSchema.safeParse({ actuel: "ancien123", nouveau: "nouveau123", confirmation: "autre12345" }).success,
    false,
  );
  assert.equal(
    motDePasseSchema.safeParse({ actuel: "meme12345", nouveau: "meme12345", confirmation: "meme12345" }).success,
    false,
  );
});

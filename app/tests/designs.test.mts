import assert from "node:assert/strict";
import test from "node:test";
import { DESIGNS, genererDepuisDescription } from "../src/lib/designs.ts";
import { imageValide, MAX_IMAGE_CHARS } from "../src/lib/images.ts";
import { blocsSchema, produitSchema } from "../src/lib/validation.ts";

test("designs préfaits : compositions valides, une seule grille produits", () => {
  assert.ok(DESIGNS.length >= 6);
  for (const d of DESIGNS) {
    const blocs = d.blocs("Ma Boutique");
    assert.ok(blocs.length <= 20, d.id);
    assert.equal(blocs.filter((b) => b.type === "produits").length, 1, d.id);
    assert.equal(blocsSchema.safeParse(blocs).success, true, d.id);
    assert.match(d.couleur, /^#[0-9a-f]{6}$/i);
  }
});

test("assistant : secteur et ton détectés, phrases du vendeur reprises", () => {
  const desc = "Je fabrique des savons naturels à la lavande en petites séries. Ingrédients bio, esprit artisanal et familial.";
  const compo = genererDepuisDescription(desc, "Savons de Marie");
  assert.equal(compo.design.id, "beaute-naturelle");
  const banniere = compo.blocs.find((b) => b.type === "banniere");
  assert.ok(banniere?.texte.includes("savons naturels"));
  const texte = compo.blocs.find((b) => b.type === "texte");
  assert.ok(texte?.texte.includes("Ingrédients bio"));
  assert.equal(blocsSchema.safeParse(compo.blocs).success, true);
});

test("assistant : description neutre = design par défaut sans fait inventé", () => {
  const compo = genererDepuisDescription("Bonjour et bienvenue chez nous, voici notre boutique.", "X");
  assert.ok(compo.resume.length >= 2);
  assert.equal(compo.blocs.filter((b) => b.type === "produits").length, 1);
});

test("images : data URL bornée acceptée, SVG et scripts refusés", () => {
  assert.equal(imageValide(""), true);
  assert.equal(imageValide("https://exemple.fr/photo.jpg"), true);
  assert.equal(imageValide("data:image/jpeg;base64,/9j/4AAQSkZJRg=="), true);
  assert.equal(imageValide("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="), false);
  assert.equal(imageValide("javascript:alert(1)"), false);
  assert.equal(imageValide("data:image/jpeg;base64," + "A".repeat(MAX_IMAGE_CHARS)), false);
});

test("produit : photo téléversée (data URL) acceptée par le schéma", () => {
  const r = produitSchema.safeParse({
    nom: "Savon", description: "", prix: "8,50", stock: "3", categorie: "",
    photoUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==", publie: true,
  });
  assert.equal(r.success, true);
});

import assert from "node:assert/strict";
import test from "node:test";
import { lireBlocs, MAX_BLOCS } from "../src/lib/blocs.ts";

const bloc = (id: string, type: string, titre = "") => ({
  id,
  type,
  titre,
  texte: "",
  imageUrl: "",
  boutonTexte: "",
  alignement: "centre",
  fond: "clair",
  taille: "normal",
});

test("lireBlocs ne garde qu'une seule grille produits", () => {
  const blocs = lireBlocs({
    blocs: [
      bloc("p1", "produits", "Nos produits"),
      bloc("t1", "texte", "Notre histoire"),
      bloc("p2", "produits", "Nos produits"),
      bloc("p3", "produits", "Nos produits"),
    ],
  });
  assert.equal(blocs.filter((b) => b.type === "produits").length, 1);
  assert.equal(blocs[0].id, "p1");
  assert.equal(blocs.length, 2);
});

test("lireBlocs rend les identifiants uniques et respecte la limite", () => {
  const entree = Array.from({ length: MAX_BLOCS + 5 }, (_, i) =>
    bloc("meme-id", i === 0 ? "produits" : "texte", `Bloc ${i}`),
  );
  const blocs = lireBlocs({ blocs: entree });
  assert.equal(blocs.length, MAX_BLOCS);
  assert.equal(new Set(blocs.map((b) => b.id)).size, blocs.length);
});

test("lireBlocs conserve les options de style enregistrées", () => {
  const blocs = lireBlocs({
    blocs: [
      { ...bloc("b1", "banniere", "Bienvenue"), alignement: "droite", fond: "sombre", taille: "grand" },
      bloc("p1", "produits"),
    ],
  });
  assert.equal(blocs[0].alignement, "droite");
  assert.equal(blocs[0].fond, "sombre");
  assert.equal(blocs[0].taille, "grand");
});

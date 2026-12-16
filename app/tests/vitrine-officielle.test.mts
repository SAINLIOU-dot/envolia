import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HREF_VITRINE_OFFICIELLE,
  SECTIONS_DOCUMENTATION,
  vitrineOfficielleVisible,
} from "../src/lib/vitrine-officielle.ts";

test("vitrine officielle visible en tête du flux par défaut", () => {
  assert.equal(vitrineOfficielleVisible(), true);
  assert.equal(vitrineOfficielleVisible("", ""), true);
  assert.equal(vitrineOfficielleVisible("  ", null), true);
});

test("vitrine officielle masquée en recherche ou catégorie active", () => {
  assert.equal(vitrineOfficielleVisible("manioc"), false);
  assert.equal(vitrineOfficielleVisible(null, "mode"), false);
  assert.equal(vitrineOfficielleVisible("manioc", "mode"), false);
});

test("sections documentation vers les pages existantes", () => {
  assert.equal(HREF_VITRINE_OFFICIELLE, "/vitrine-envolia");
  const hrefs = SECTIONS_DOCUMENTATION.map((s) => s.href);
  assert.ok(hrefs.includes("/tarifs"));
  assert.ok(hrefs.includes("/tremplin"));
  assert.ok(hrefs.includes("/tremplin#portes"));
  assert.ok(hrefs.includes("/tremplin#incubation"));
  for (const section of SECTIONS_DOCUMENTATION) {
    assert.ok(section.titre.length > 0);
    assert.ok(section.accroche.length > 0);
  }
});

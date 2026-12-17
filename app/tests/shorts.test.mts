import { test } from "node:test";
import assert from "node:assert/strict";
import { trierShorts, validerShort, videoValide, MAX_VIDEO_CHARS } from "../src/lib/shorts.ts";

test("videoValide accepte https mp4/webm et data URL bornée", () => {
  assert.equal(videoValide("https://cdn.exemple.fr/video.mp4"), true);
  assert.equal(videoValide("https://cdn.exemple.fr/video.WEBM?x=1"), true);
  assert.equal(videoValide("data:video/mp4;base64,AAAA"), true);
  assert.equal(videoValide("data:video/webm;base64,AAAA"), true);
});

test("videoValide refuse http, autres formats et data URL trop lourde", () => {
  assert.equal(videoValide("http://cdn.exemple.fr/video.mp4"), false);
  assert.equal(videoValide("https://cdn.exemple.fr/video.mov"), false);
  assert.equal(videoValide("https://youtube.com/watch?v=abc"), false);
  assert.equal(videoValide("data:video/quicktime;base64,AAAA"), false);
  assert.equal(videoValide("data:video/mp4;base64," + "A".repeat(MAX_VIDEO_CHARS)), false);
  assert.equal(videoValide(""), false);
});

test("validerShort contrôle titre et produit optionnel", () => {
  const ok = validerShort({ titre: "  Mon savon  ", description: " Fait main ", videoUrl: "https://x.fr/a.mp4", produitId: "" });
  assert.equal(ok.succes, true);
  if (ok.succes) {
    assert.equal(ok.donnees.titre, "Mon savon");
    assert.equal(ok.donnees.produitId, null);
  }
  assert.equal(validerShort({ titre: "ab", description: "", videoUrl: "https://x.fr/a.mp4", produitId: "" }).succes, false);
  assert.equal(validerShort({ titre: "Titre correct", description: "", videoUrl: "pas-une-url", produitId: "" }).succes, false);
});

test("trierShorts : récence d'abord, likes/vues départagent le même jour", () => {
  const jour = new Date("2026-12-17T10:00:00Z");
  const trie = trierShorts([
    { id: "vieux-populaire", createdAt: new Date("2026-12-10T10:00:00Z"), vues: 9999, likes: 999 },
    { id: "recent-calme", createdAt: jour, vues: 3, likes: 0 },
    { id: "recent-aime", createdAt: new Date("2026-12-17T09:00:00Z"), vues: 10, likes: 5 },
  ]);
  assert.deepEqual(trie.map((s) => s.id), ["recent-aime", "recent-calme", "vieux-populaire"]);
});

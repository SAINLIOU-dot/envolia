import { test } from "node:test";
import assert from "node:assert/strict";
import { basculerTheme, resoudreTheme, themeDepuisCookies } from "../src/lib/theme.ts";

test("choix mémorisé prioritaire sur le système", () => {
  assert.equal(resoudreTheme("dark", false), "dark");
  assert.equal(resoudreTheme("light", true), "light");
});

test("sans choix mémorisé, on suit prefers-color-scheme", () => {
  assert.equal(resoudreTheme(null, true), "dark");
  assert.equal(resoudreTheme(undefined, false), "light");
  assert.equal(resoudreTheme("nimporte-quoi", true), "dark");
});

test("bascule clair / sombre", () => {
  assert.equal(basculerTheme("light"), "dark");
  assert.equal(basculerTheme("dark"), "light");
});

test("lecture du cookie de thème", () => {
  assert.equal(themeDepuisCookies("a=1; envolia-theme=dark; b=2"), "dark");
  assert.equal(themeDepuisCookies("envolia-theme=light"), "light");
  assert.equal(themeDepuisCookies("a=1"), null);
  assert.equal(themeDepuisCookies("envolia-theme=bleu"), null);
});

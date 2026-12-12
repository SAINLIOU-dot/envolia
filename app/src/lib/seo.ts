/**
 * SEO — URL publique du site pour métadonnées, sitemap et robots.
 * NEXT_PUBLIC_URL si renseignée (domaine définitif), sinon l'adresse
 * Vercel actuelle. Ne pas confondre avec urlBase() de stripe.ts, qui
 * sert aux redirections de paiement (repli localhost en développement).
 */
export function urlSite(): string {
  const brut = process.env.NEXT_PUBLIC_URL?.trim();
  if (brut) return brut.replace(/\/+$/, "");
  return "https://envolia.vercel.app";
}

/** Image utilisable en OpenGraph : URL https uniquement (pas de data URL). */
export function imageOg(photos?: string[]): string {
  const https = photos?.find((p) => p.startsWith("https://"));
  return https ?? `${urlSite()}/icon.png`;
}

/** Description meta propre : texte tronqué sans couper un mot. */
export function descriptionMeta(texte: string | null | undefined, repli: string): string {
  const propre = (texte ?? "").replace(/\s+/g, " ").trim();
  if (!propre) return repli;
  if (propre.length <= 160) return propre;
  return `${propre.slice(0, 157).replace(/\s+\S*$/, "")}…`;
}

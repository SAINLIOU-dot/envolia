/**
 * Logique pure de la conversion client -> vendeur.
 * Le compte, ses commandes, favoris et messages sont conservés :
 * seule la boutique est créée et le rôle CLIENT devient SELLER.
 * Un ADMIN qui ouvre une boutique garde son rôle ADMIN.
 */

export function roleApresConversion<R extends string>(role: R): R | "SELLER" {
  return role === "CLIENT" ? "SELLER" : role;
}

/** Slug libre à partir d'une base et des slugs déjà pris : base, base-2, base-3… */
export function slugLibre(base: string, slugsPris: Iterable<string>): string {
  const pris = new Set(slugsPris);
  if (!pris.has(base)) return base;
  for (let i = 2; ; i++) {
    const candidat = `${base}-${i}`;
    if (!pris.has(candidat)) return candidat;
  }
}

/** Destination du lien « Devenir vendeur » selon l'état de connexion. */
export function lienDevenirVendeur(connecte: boolean): string {
  return connecte ? "/dashboard/devenir-vendeur" : "/inscription";
}

/** callbackUrl sûr : chemin interne uniquement, jamais une URL externe. */
export function callbackSur(valeur: unknown, defaut = "/dashboard"): string {
  if (typeof valeur !== "string") return defaut;
  if (!valeur.startsWith("/") || valeur.startsWith("//")) return defaut;
  return valeur;
}

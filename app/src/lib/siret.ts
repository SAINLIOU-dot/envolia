/**
 * Vérification du SIRET — contrôle du format officiel uniquement :
 * 14 chiffres et clé de contrôle de Luhn valide (algorithme INSEE).
 * Cas particulier connu : La Poste (SIREN 356 000 000) n'utilise pas
 * Luhn ; un SIRET La Poste est valide si la somme de ses chiffres est
 * un multiple de 5.
 *
 * Honnêteté : ce contrôle ne prouve ni l'existence de l'entreprise au
 * répertoire SIRENE, ni l'identité du vendeur (pas d'appel INSEE en
 * ligne). Le libellé affiché est donc « SIRET vérifié » au sens du
 * format officiel, avec une infobulle qui l'explique.
 */

/** SIRET de 14 chiffres dont la clé de contrôle est valide. */
export function siretValide(valeur: string | null | undefined): boolean {
  const siret = (valeur ?? "").replace(/\s/g, "");
  if (!/^\d{14}$/.test(siret)) return false;
  // La Poste : somme des chiffres multiple de 5 (règle INSEE dédiée).
  if (siret.startsWith("356000000")) {
    return [...siret].reduce((somme, c) => somme + Number(c), 0) % 5 === 0;
  }
  // Algorithme de Luhn : un chiffre sur deux est doublé en partant de
  // l'avant-dernier, le total doit être un multiple de 10.
  let total = 0;
  for (let i = 0; i < 14; i++) {
    let chiffre = Number(siret[13 - i]);
    if (i % 2 === 1) {
      chiffre *= 2;
      if (chiffre > 9) chiffre -= 9;
    }
    total += chiffre;
  }
  return total % 10 === 0;
}

/**
 * Badge « SIRET vérifié » : vrai si le contrôle a été enregistré à
 * l'inscription/bascule (siretVerifie), ou — pour les boutiques créées
 * avant ce chantier — si le SIRET présent passe le contrôle à la volée.
 */
export function estSiretVerifie(shop: {
  siret?: string | null;
  siretVerifie?: boolean | null;
}): boolean {
  return Boolean(shop.siretVerifie) || siretValide(shop.siret);
}

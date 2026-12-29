/**
 * Logique pure de l'onglet Profil (façon réseau social) : initiales
 * d'avatar, libellés de rôle, « membre depuis ». Aucune donnée inventée :
 * tout vient du compte réel.
 */

export const LIBELLES_ROLE: Record<string, string> = {
  CLIENT: "Client",
  SELLER: "Vendeur",
  INCUBATED_SELLER: "Vendeur incubé",
  ADMIN: "Admin",
};

export function libelleRole(role: string): string {
  return LIBELLES_ROLE[role] ?? role;
}

/** Nom affiché : prénom + nom, sinon la partie locale de l'e-mail. */
export function nomAffiche(
  prenom: string | null | undefined,
  nom: string | null | undefined,
  email: string,
): string {
  const complet = [prenom, nom].map((v) => v?.trim()).filter(Boolean).join(" ");
  return complet || email.split("@")[0] || "Membre Envolia";
}

/** Initiales pour l'avatar sans photo : « Saliou Saidou » -> « SS ». */
export function initiales(nomComplet: string): string {
  const mots = nomComplet.trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return "E";
  const lettres = mots.slice(0, 2).map((m) => m[0]!.toUpperCase());
  return lettres.join("");
}

/** « Membre depuis décembre 2026 » à partir de la date de création. */
export function membreDepuis(date: Date): string {
  const mois = date.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Europe/Paris" });
  return `Membre depuis ${mois}`;
}

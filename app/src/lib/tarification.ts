/**
 * Tarification panier/commande — livraison par boutique et codes promo.
 *
 * Décisions documentées (chantier livraison/promo/SEO, 12 déc. 2026) :
 * - Les frais de port sont un forfait par boutique, offerts dès que le
 *   sous-total produits NET (après remise promo) atteint le seuil franco.
 * - La commission Envolia se calcule sur les produits nets de remise
 *   uniquement : les frais de port ne sont pas du chiffre d'affaires
 *   vendeur, ils remboursent l'expédition.
 * - Un seul code promo par commande ; la remise est plafonnée au
 *   sous-total produits (jamais de total négatif, le port reste dû).
 * Tous les montants sont en centimes entiers, calculés côté serveur.
 */

export type ReglagesLivraison = {
  fraisPortCents: number;
  francoSeuilCents: number | null;
  delaiExpeditionJours: number;
};

/** Frais de port pour un sous-total produits net de remise. */
export function calculerFraisPort(
  reglages: Pick<ReglagesLivraison, "fraisPortCents" | "francoSeuilCents">,
  sousTotalNetCents: number,
): number {
  if (reglages.fraisPortCents <= 0) return 0;
  if (
    reglages.francoSeuilCents !== null &&
    reglages.francoSeuilCents > 0 &&
    sousTotalNetCents >= reglages.francoSeuilCents
  ) {
    return 0;
  }
  return reglages.fraisPortCents;
}

/** Montant manquant pour la livraison offerte, ou null si sans objet. */
export function manquePourFranco(
  reglages: Pick<ReglagesLivraison, "fraisPortCents" | "francoSeuilCents">,
  sousTotalNetCents: number,
): number | null {
  if (reglages.fraisPortCents <= 0) return null;
  if (!reglages.francoSeuilCents || reglages.francoSeuilCents <= 0) return null;
  const manque = reglages.francoSeuilCents - sousTotalNetCents;
  return manque > 0 ? manque : null;
}

/** Libellé livraison affiché sur vitrine et fiche produit. */
export function libelleLivraison(
  reglages: ReglagesLivraison,
  formatPrix: (cents: number) => string,
): string {
  const delai =
    reglages.delaiExpeditionJours <= 1
      ? "Expédié sous 24 h"
      : `Expédié sous ${reglages.delaiExpeditionJours} jours`;
  if (reglages.fraisPortCents <= 0) {
    // Port à 0 sans seuil franco : livraison non configurée par le
    // vendeur, ne pas promettre « offerte » au client.
    if (!reglages.francoSeuilCents || reglages.francoSeuilCents <= 0) {
      return `${delai} · Livraison à confirmer par la boutique`;
    }
    return `${delai} · Livraison offerte`;
  }
  const port = `Livraison ${formatPrix(reglages.fraisPortCents)}`;
  if (reglages.francoSeuilCents && reglages.francoSeuilCents > 0) {
    return `${delai} · ${port} · offerte dès ${formatPrix(reglages.francoSeuilCents)} d'achat`;
  }
  return `${delai} · ${port}`;
}

export type PromoApplicable = {
  code: string;
  type: string; // "pourcentage" | "montant"
  valeur: number; // pourcentage 1-90, ou centimes
  actif: boolean;
  dateExpiration: Date | null;
  utilisationMax: number | null;
  utilisations: number;
};

/** Remise en centimes, plafonnée au sous-total produits. */
export function calculerRemise(
  promo: Pick<PromoApplicable, "type" | "valeur">,
  sousTotalCents: number,
): number {
  if (sousTotalCents <= 0) return 0;
  const brut =
    promo.type === "pourcentage"
      ? Math.round((sousTotalCents * promo.valeur) / 100)
      : promo.valeur;
  return Math.max(0, Math.min(brut, sousTotalCents));
}

/**
 * Vérifie qu'un code promo peut s'appliquer. Retourne un message
 * d'erreur en français, ou null si le code est utilisable.
 */
export function erreurPromo(
  promo: PromoApplicable | null,
  maintenant: Date = new Date(),
): string | null {
  if (!promo) return "Ce code promo n'existe pas pour cette boutique.";
  if (!promo.actif) return "Ce code promo n'est plus actif.";
  if (promo.dateExpiration && promo.dateExpiration.getTime() < maintenant.getTime()) {
    return "Ce code promo est expiré.";
  }
  if (promo.utilisationMax !== null && promo.utilisations >= promo.utilisationMax) {
    return "Ce code promo a atteint son nombre maximum d'utilisations.";
  }
  return null;
}

/** Normalise un code saisi : majuscules, sans espaces. */
export function normaliserCodePromo(brut: string): string {
  return brut.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Totaux complets d'un panier/commande, source unique de vérité :
 * total = sous-total produits - remise + frais de port ;
 * base de commission = produits nets de remise (hors port).
 */
export function calculerTotaux(params: {
  sousTotalCents: number;
  reglages: Pick<ReglagesLivraison, "fraisPortCents" | "francoSeuilCents">;
  promo?: Pick<PromoApplicable, "type" | "valeur"> | null;
}) {
  const remiseCents = params.promo
    ? calculerRemise(params.promo, params.sousTotalCents)
    : 0;
  const produitsNetsCents = params.sousTotalCents - remiseCents;
  const fraisPortCents = calculerFraisPort(params.reglages, produitsNetsCents);
  return {
    sousTotalCents: params.sousTotalCents,
    remiseCents,
    produitsNetsCents,
    fraisPortCents,
    totalCents: produitsNetsCents + fraisPortCents,
    manquePourFrancoCents: manquePourFranco(params.reglages, produitsNetsCents),
  };
}

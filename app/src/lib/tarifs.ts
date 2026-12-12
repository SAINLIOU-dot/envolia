/**
 * Tarifs publics Envolia — calculs purs du simulateur de commission.
 *
 * Honnêteté (étude du 12 déc. 2026, etude-marche-simulation-commission.md) :
 * la grille 8 % marketplace / 4 % ventes directes a été DÉCIDÉE le
 * 12 déc. 2026, et COMMISSION_PCT=8 / COMMISSION_DIRECT_PCT=4 sont posées
 * en production. Le taux n'est jamais codé en dur dans les pages : il
 * vient de COMMISSION_PCT / COMMISSION_DIRECT_PCT via tauxAffiches()
 * (repli sur la grille décidée si l'environnement n'est pas réglé, par
 * exemple en local). Les paiements restent en simulation pendant la
 * phase pilote (Stripe non branché) : aucun argent réel ne circule.
 *
 * Règles déjà codées dans la plateforme et rappelées ici : commission
 * jamais sur les frais de port, calculée après remise promo, aucun
 * abonnement, aucun frais de fiche. Tous les montants en centimes entiers.
 */

/** Grille décidée le 12 déc. 2026, repli d'affichage sans environnement réglé. */
export const TAUX_ENVISAGE_MARKETPLACE_PCT = 8;
export const TAUX_ENVISAGE_DIRECT_PCT = 4;

/** Bornes du simulateur public. */
export const BORNES_SIMULATEUR = {
  prixMinCents: 500, // 5 €
  prixMaxCents: 20_000, // 200 €
  commandesMin: 1,
  commandesMax: 200,
  tauxMarketplaceMinPct: 5,
  tauxMarketplaceMaxPct: 12,
  tauxDirectMinPct: 0,
  tauxDirectMaxPct: 8,
} as const;

/**
 * Hypothèses de comparaison (vérifiées le 12 déc. 2026, étude de marché) :
 * - Etsy France : 6,5 % transaction + 4 % + 0,30 € paiement + 1,14 %
 *   réglementaire + fiche 0,20 $ (≈ 0,18 €) par vente ; publicité externe
 *   +15 % du prix quand la vente vient d'une pub Etsy.
 * - Amazon Handmade : 12,37 % de frais de vente (abonnement offert après
 *   sélection, non compté ici).
 * Frais de port exclus des deux côtés, comme chez Envolia.
 */
export const HYPOTHESES_COMPARAISON = {
  etsyPct: 6.5 + 4 + 1.14,
  etsyFixeCents: 30 + 18,
  etsyPubExternePct: 15,
  amazonHandmadePct: 12.37,
} as const;

export type SourceVente = "marketplace" | "directe";

function borner(valeur: number, min: number, max: number): number {
  if (!Number.isFinite(valeur)) return min;
  return Math.min(max, Math.max(min, valeur));
}

/** Commission en centimes pour un prix produits net de remise. */
export function calculerCommissionCents(prixCents: number, tauxPct: number): number {
  const prix = Math.max(0, Math.round(prixCents));
  const taux = borner(tauxPct, 0, 100);
  return Math.round((prix * taux) / 100);
}

export type LigneComparaison = {
  id: "envolia" | "etsy" | "etsy-pub" | "amazon";
  nom: string;
  fraisParVenteCents: number;
  vendeurParVenteCents: number;
  fraisMoisCents: number;
  vendeurMoisCents: number;
  /** Frais rapportés au prix de vente, en % (une décimale). */
  tauxEffectifPct: number;
};

export type SimulationTarifs = {
  prixCents: number;
  commandesParMois: number;
  source: SourceVente;
  tauxMarketplacePct: number;
  tauxDirectPct: number;
  /** Taux Envolia retenu selon la source choisie. */
  tauxAppliquePct: number;
  caMoisCents: number;
  commissionParVenteCents: number;
  vendeurParVenteCents: number;
  commissionMoisCents: number;
  vendeurMoisCents: number;
  comparaisons: LigneComparaison[];
};

function ligne(
  id: LigneComparaison["id"],
  nom: string,
  prixCents: number,
  commandes: number,
  fraisParVenteCents: number,
): LigneComparaison {
  const frais = Math.min(prixCents, Math.max(0, fraisParVenteCents));
  const vendeur = prixCents - frais;
  return {
    id,
    nom,
    fraisParVenteCents: frais,
    vendeurParVenteCents: vendeur,
    fraisMoisCents: frais * commandes,
    vendeurMoisCents: vendeur * commandes,
    tauxEffectifPct:
      prixCents > 0 ? Math.round((frais / prixCents) * 1000) / 10 : 0,
  };
}

/**
 * Simulation complète : entrées bornées, résultats par vente et par mois,
 * comparaison Etsy (avec et sans pub externe) et Amazon Handmade sur le
 * même panier produits, hors frais de port.
 */
export function simulerTarifs(params: {
  prixCents: number;
  commandesParMois: number;
  source: SourceVente;
  tauxMarketplacePct?: number;
  tauxDirectPct?: number;
}): SimulationTarifs {
  const prixCents = Math.round(
    borner(params.prixCents, BORNES_SIMULATEUR.prixMinCents, BORNES_SIMULATEUR.prixMaxCents),
  );
  const commandesParMois = Math.round(
    borner(params.commandesParMois, BORNES_SIMULATEUR.commandesMin, BORNES_SIMULATEUR.commandesMax),
  );
  // Les curseurs bornent les taux testés (5-12 % marketplace) ; le calcul,
  // lui, accepte tout taux plausible pour pouvoir afficher un taux en
  // vigueur réglé dans l'environnement, même hors de cette fourchette.
  const tauxMarketplacePct = borner(
    params.tauxMarketplacePct ?? TAUX_ENVISAGE_MARKETPLACE_PCT,
    0,
    100,
  );
  const tauxDirectPct = borner(
    params.tauxDirectPct ?? TAUX_ENVISAGE_DIRECT_PCT,
    0,
    100,
  );
  const tauxAppliquePct =
    params.source === "directe" ? tauxDirectPct : tauxMarketplacePct;

  const commissionParVenteCents = calculerCommissionCents(prixCents, tauxAppliquePct);
  const fraisEtsy =
    calculerCommissionCents(prixCents, HYPOTHESES_COMPARAISON.etsyPct) +
    HYPOTHESES_COMPARAISON.etsyFixeCents;
  const fraisEtsyPub =
    fraisEtsy +
    calculerCommissionCents(prixCents, HYPOTHESES_COMPARAISON.etsyPubExternePct);
  const fraisAmazon = calculerCommissionCents(
    prixCents,
    HYPOTHESES_COMPARAISON.amazonHandmadePct,
  );

  return {
    prixCents,
    commandesParMois,
    source: params.source,
    tauxMarketplacePct,
    tauxDirectPct,
    tauxAppliquePct,
    caMoisCents: prixCents * commandesParMois,
    commissionParVenteCents,
    vendeurParVenteCents: prixCents - commissionParVenteCents,
    commissionMoisCents: commissionParVenteCents * commandesParMois,
    vendeurMoisCents: (prixCents - commissionParVenteCents) * commandesParMois,
    comparaisons: [
      ligne("envolia", "Envolia", prixCents, commandesParMois, commissionParVenteCents),
      ligne("etsy", "Etsy (France)", prixCents, commandesParMois, fraisEtsy),
      ligne("etsy-pub", "Etsy via pub externe", prixCents, commandesParMois, fraisEtsyPub),
      ligne("amazon", "Amazon Handmade", prixCents, commandesParMois, fraisAmazon),
    ],
  };
}

function lirePctEnv(brut: string | undefined): number | null {
  if (!brut?.trim()) return null;
  const pct = Number(brut.trim().replace(",", "."));
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
  return pct;
}

export type TauxAffiches = {
  marketplacePct: number;
  directPct: number;
  /** true si COMMISSION_PCT est réglée : taux en vigueur, pas une hypothèse. */
  enVigueur: boolean;
};

/**
 * Taux à afficher sur les pages publiques : ceux de l'environnement s'ils
 * sont réglés (taux en vigueur, le cas en production), sinon la grille
 * décidée le 12 déc. 2026. Le taux
 * direct retombe sur le taux marketplace si COMMISSION_DIRECT_PCT est vide,
 * comme dans commandes.ts.
 */
export function tauxAffiches(
  env: Record<string, string | undefined> = process.env,
): TauxAffiches {
  const marketplace = lirePctEnv(env.COMMISSION_PCT);
  if (marketplace === null) {
    return {
      marketplacePct: TAUX_ENVISAGE_MARKETPLACE_PCT,
      directPct: TAUX_ENVISAGE_DIRECT_PCT,
      enVigueur: false,
    };
  }
  return {
    marketplacePct: marketplace,
    directPct: lirePctEnv(env.COMMISSION_DIRECT_PCT) ?? marketplace,
    enVigueur: true,
  };
}

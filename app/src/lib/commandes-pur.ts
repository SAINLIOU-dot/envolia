/**
 * Logique pure des commandes : taux de commission et isolation
 * simulation/réel. Aucun accès base, testable sans PostgreSQL.
 *
 * Grille décidée le 12 déc. 2026 : 8 % marketplace / 4 % direct.
 * COMMISSION_PCT / COMMISSION_DIRECT_PCT priment quand elles sont
 * réglées ; sinon repli sur la grille décidée, comme l'affichage
 * public (tarifs.ts) — sinon une commande créée sans environnement
 * réglé figait une commission de 0 € incohérente avec les pages.
 */

export type SourceCommande = "MARKETPLACE" | "DOMAINE" | "DIRECT";

export const TAUX_MARKETPLACE_DEFAUT_PCT = 8;
export const TAUX_DIRECT_DEFAUT_PCT = 4;

function lirePct(brut: string | undefined): number | null {
  if (!brut?.trim()) return null;
  const pct = Number(brut.trim().replace(",", "."));
  if (!Number.isFinite(pct) || pct < 0 || pct > 100) return null;
  return pct;
}

export function tauxCommissionPct(
  env: Record<string, string | undefined> = process.env,
): number {
  return lirePct(env.COMMISSION_PCT) ?? TAUX_MARKETPLACE_DEFAUT_PCT;
}

/** Taux direct (domaine propre / partage) : env, sinon grille décidée 4 %. */
export function tauxCommissionDirectPct(
  env: Record<string, string | undefined> = process.env,
): number {
  return lirePct(env.COMMISSION_DIRECT_PCT) ?? TAUX_DIRECT_DEFAUT_PCT;
}

export function tauxCommissionPourSource(
  source: SourceCommande,
  env: Record<string, string | undefined> = process.env,
): number {
  return source === "MARKETPLACE"
    ? tauxCommissionPct(env)
    : tauxCommissionDirectPct(env);
}

/** Commission sur les produits nets de remise, jamais sur le port. */
export function calculerCommission(totalCents: number, pct: number): number {
  if (pct <= 0 || totalCents <= 0) return 0;
  return Math.round((totalCents * pct) / 100);
}

/**
 * Isolation simulation/réel : une commande en simulation ne décrémente
 * JAMAIS le stock réel (choix le plus sûr : rien à restocker, aucun
 * effet de bord sur la boutique).
 */
export function doitDecrementerStock(params: {
  modePaiement?: string | null;
  simulee?: boolean;
}): boolean {
  return !params.simulee && params.modePaiement !== "simulation";
}

/** Restock à l'annulation : seulement si le stock avait été décrémenté. */
export function doitRestocker(params: {
  modePaiement?: string | null;
  statut: string;
}): boolean {
  return (
    params.modePaiement !== "simulation" &&
    ["payee", "expediee"].includes(params.statut)
  );
}

/** Libellé français de la source d'achat, affiché au client. */
export function libelleSourceCommande(source: string): string {
  switch (source) {
    case "DIRECT":
      return "Lien du vendeur";
    case "DOMAINE":
      return "Domaine du vendeur";
    default:
      return "Marketplace Envolia";
  }
}

/**
 * Simulateur d'éligibilité au financement vendeur — LECTURE SEULE.
 *
 * Aucune offre, aucun engagement, aucun argent : on montre au vendeur où
 * il en est par rapport à des critères prudents, et ce que donnerait une
 * micro-avance remboursée en partage de chiffre d'affaires.
 *
 * Garde-fous (voir modele-economique-anti-ruine.md) :
 * - financement seulement après ~6 mois de validation des ventes ;
 * - micro-avances pilotes 500 à 2 000 €, jamais plus d'un mois de CA ;
 * - remboursement en % du CA jusqu'à un cap bas (1,3× ici) ;
 * - durée maximale 3 ans (long-stop), puis perte acceptée côté Envolia,
 *   pas de dette éternelle pour le vendeur ;
 * - jamais d'argent non encaissé : l'exposition réelle restera plafonnée
 *   par les commissions nettes déjà encaissées (décision humaine).
 * Validation juridique et humaine indispensable avant tout financement.
 *
 * Module pur (aucun accès base) : testable en unitaire.
 * Montants en centimes entiers.
 */

export const SEUILS_FINANCEMENT = {
  /** Ancienneté d'activité requise (mois), sauf volume prouvé. */
  moisActiviteMin: 6,
  /** Alternative à l'ancienneté : commandes payées prouvées. */
  commandesMinAlternative: 30,
  /** CA mensuel moyen (90 j) minimal : une avance de 500 € doit rester ≤ 1 mois de CA. */
  caMensuelMinCents: 50_000,
  /** Régularité : mois avec au moins une vente payée, sur les 6 derniers. */
  moisAvecVentesMin: 3,
  /** Note moyenne minimale quand il y a des avis. */
  noteMin: 4,
  /** Fourchette micro-avance pilote. */
  avanceMinCents: 50_000,
  avanceMaxCents: 200_000,
  /** Plafond de remboursement (cap) : 1,3× le montant avancé. */
  capMultiplicateur: 1.3,
  /** % du CA remboursé par défaut et bornes du curseur. */
  remboursementPctDefaut: 5,
  remboursementPctMin: 3,
  remboursementPctMax: 10,
  /** Long-stop : 36 mois maximum. */
  dureeMaxMois: 36,
} as const;

export type IndicateursFinancement = {
  /** CA produits nets de remise, hors port, commandes payées. */
  ca30JoursCents: number;
  ca90JoursCents: number;
  ca180JoursCents: number;
  /** Commandes payées au total. */
  nbCommandesPayees: number;
  /** Mois depuis la première vente payée (ou création boutique si aucune). */
  moisActivite: number;
  /** Mois avec ≥1 vente payée sur les 6 derniers mois (0-6). */
  moisAvecVentes: number;
  noteMoyenne: number | null;
  nbAvis: number;
};

export type CritereFinancement = {
  id: string;
  libelle: string;
  ok: boolean;
  /** Ce que vaut le vendeur aujourd'hui, en clair. */
  valeur: string;
  /** Le seuil demandé, en clair. */
  seuil: string;
  /** Comment y arriver si ce n'est pas encore bon. */
  conseil: string;
  poids: number;
};

export type EligibiliteFinancement = {
  eligible: boolean;
  /** Score transparent 0-100, somme des poids des critères remplis. */
  score: number;
  criteres: CritereFinancement[];
  caMensuelMoyenCents: number;
  /** Montant indicatif maximal (0 si non éligible). */
  montantMaxCents: number;
  montantMinCents: number;
};

function euros(cents: number): string {
  return `${(cents / 100).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} €`;
}

export function evaluerEligibilite(
  ind: IndicateursFinancement,
): EligibiliteFinancement {
  const s = SEUILS_FINANCEMENT;
  const caMensuelMoyenCents = Math.round(ind.ca90JoursCents / 3);
  const ancienneteOk =
    ind.moisActivite >= s.moisActiviteMin ||
    ind.nbCommandesPayees >= s.commandesMinAlternative;
  const caOk = caMensuelMoyenCents >= s.caMensuelMinCents;
  const regulariteOk = ind.moisAvecVentes >= s.moisAvecVentesMin;
  const noteOk = ind.noteMoyenne === null || ind.noteMoyenne >= s.noteMin;

  const criteres: CritereFinancement[] = [
    {
      id: "anciennete",
      libelle: "Activité prouvée dans le temps",
      ok: ancienneteOk,
      valeur: `${ind.moisActivite} mois d'activité, ${ind.nbCommandesPayees} commande(s) payée(s)`,
      seuil: `${s.moisActiviteMin} mois d'activité ou ${s.commandesMinAlternative} commandes payées`,
      conseil:
        "Continuez à vendre régulièrement : le financement n'arrive qu'après une période de validation, jamais sur des promesses.",
      poids: 30,
    },
    {
      id: "ca-mensuel",
      libelle: "Chiffre d'affaires mensuel suffisant",
      ok: caOk,
      valeur: `${euros(caMensuelMoyenCents)} / mois en moyenne (90 jours)`,
      seuil: `au moins ${euros(s.caMensuelMinCents)} / mois`,
      conseil:
        "Publiez plus de produits avec photos, partagez votre lien boutique (QR code sur les marchés) et soignez vos fiches : c'est le CA réel qui débloque une avance.",
      poids: 35,
    },
    {
      id: "regularite",
      libelle: "Ventes régulières",
      ok: regulariteOk,
      valeur: `${ind.moisAvecVentes} mois avec ventes sur les 6 derniers`,
      seuil: `au moins ${s.moisAvecVentesMin} mois avec ventes sur 6`,
      conseil:
        "Une vente chaque mois vaut mieux qu'un gros mois isolé : relancez vos clients, ajoutez des nouveautés, créez un code promo.",
      poids: 20,
    },
    {
      id: "note",
      libelle: "Clients satisfaits",
      ok: noteOk,
      valeur:
        ind.noteMoyenne === null
          ? "pas encore d'avis"
          : `${ind.noteMoyenne.toFixed(1).replace(".", ",")} / 5 sur ${ind.nbAvis} avis`,
      seuil: `au moins ${s.noteMin} / 5 quand il y a des avis`,
      conseil:
        "Répondez aux messages et aux avis, expédiez dans les délais annoncés : la satisfaction client protège vos ventes futures.",
      poids: 15,
    },
  ];

  const score = criteres.reduce((n, c) => n + (c.ok ? c.poids : 0), 0);
  const eligible = criteres.every((c) => c.ok);
  // Plafond prudent : ≤ 1 mois de CA moyen, borné à la fourchette pilote,
  // arrondi à la cinquantaine d'euros inférieure.
  const plafondBrut = Math.min(s.avanceMaxCents, caMensuelMoyenCents);
  const montantMaxCents = eligible
    ? Math.floor(plafondBrut / 5_000) * 5_000
    : 0;

  return {
    eligible: eligible && montantMaxCents >= s.avanceMinCents,
    score,
    criteres,
    caMensuelMoyenCents,
    montantMaxCents:
      eligible && montantMaxCents >= s.avanceMinCents ? montantMaxCents : 0,
    montantMinCents: s.avanceMinCents,
  };
}

export type LigneSimulation = {
  mois: number;
  remboursementCents: number;
  cumuleCents: number;
  resteCents: number;
};

export type SimulationFinancement = {
  montantCents: number;
  capCents: number;
  remboursementPct: number;
  caMensuelCents: number;
  remboursementMensuelCents: number;
  /** Mois pour atteindre le cap au CA actuel (null si CA nul). */
  dureeEstimeeMois: number | null;
  /** Le cap est-il atteint avant le long-stop de 36 mois ? */
  capAtteintDansDelai: boolean;
  /** Reste non remboursé au bout de 36 mois (perte acceptée, pas une dette). */
  resteApresLongStopCents: number;
  lignes: LigneSimulation[];
};

/**
 * Simulation mois par mois à CA mensuel constant (hypothèse affichée) :
 * remboursement = % du CA, jusqu'au cap 1,3×, arrêt à 36 mois.
 */
export function simulerFinancement(params: {
  montantCents: number;
  remboursementPct: number;
  caMensuelCents: number;
}): SimulationFinancement {
  const s = SEUILS_FINANCEMENT;
  const montantCents = Math.max(0, Math.round(params.montantCents));
  const pct = Math.min(
    s.remboursementPctMax,
    Math.max(s.remboursementPctMin, params.remboursementPct),
  );
  const caMensuelCents = Math.max(0, Math.round(params.caMensuelCents));
  const capCents = Math.round(montantCents * s.capMultiplicateur);
  const remboursementMensuelCents = Math.round((caMensuelCents * pct) / 100);

  const lignes: LigneSimulation[] = [];
  let cumule = 0;
  for (let mois = 1; mois <= s.dureeMaxMois && cumule < capCents; mois++) {
    if (remboursementMensuelCents <= 0) break;
    const versement = Math.min(remboursementMensuelCents, capCents - cumule);
    cumule += versement;
    lignes.push({
      mois,
      remboursementCents: versement,
      cumuleCents: cumule,
      resteCents: capCents - cumule,
    });
  }

  return {
    montantCents,
    capCents,
    remboursementPct: pct,
    caMensuelCents,
    remboursementMensuelCents,
    dureeEstimeeMois:
      remboursementMensuelCents > 0
        ? Math.ceil(capCents / remboursementMensuelCents)
        : null,
    capAtteintDansDelai: cumule >= capCents && capCents > 0,
    resteApresLongStopCents: capCents - cumule,
    lignes,
  };
}

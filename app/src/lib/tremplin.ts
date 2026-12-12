import { calculerCommissionCents, type TauxAffiches } from "./tarifs";

/**
 * Le tremplin Envolia — données et calculs purs des différenciateurs,
 * partagés par l'accueil, la page publique /tremplin et le tableau de bord.
 *
 * Honnêteté : ce module ne décrit que ce qui existe ou ce qui est annoncé
 * comme en préparation. Les taux ne sont jamais codés en dur ici : ils
 * viennent de tauxAffiches() (src/lib/tarifs.ts), réglés par
 * COMMISSION_PCT / COMMISSION_DIRECT_PCT en production. Les paiements
 * réels ne sont pas encore ouverts (phase pilote en simulation) et le
 * financement n'existe qu'en simulateur en lecture seule : aucune offre
 * de crédit, aucune promesse.
 *
 * Module pur (aucun accès base, aucun process.env) : utilisable côté
 * client et testable en unitaire. Montants en centimes entiers.
 */

/** Prix de l'exemple chiffré affiché sur l'accueil et /tremplin : 45 €. */
export const PRIX_EXEMPLE_CENTS = 4_500;

export function formatEuros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

export function formatPct(pct: number): string {
  return `${pct.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} %`;
}

export type ExempleCommission = {
  prixCents: number;
  marketplace: { tauxPct: number; commissionCents: number; vendeurCents: number };
  directe: { tauxPct: number; commissionCents: number; vendeurCents: number };
  /** Ce que le vendeur garde en plus quand il amène lui-même le client. */
  gainDirectCents: number;
};

/**
 * Exemple concret, hors frais de port (jamais commissionnés) et après
 * remise éventuelle : ce que garde le vendeur sur une même vente selon
 * la source du client, tracée à chaque commande.
 */
export function exempleCommission(
  taux: Pick<TauxAffiches, "marketplacePct" | "directPct">,
  prixCents: number = PRIX_EXEMPLE_CENTS,
): ExempleCommission {
  const prix = Math.max(0, Math.round(prixCents));
  const commissionMarketplace = calculerCommissionCents(prix, taux.marketplacePct);
  const commissionDirecte = calculerCommissionCents(prix, taux.directPct);
  return {
    prixCents: prix,
    marketplace: {
      tauxPct: taux.marketplacePct,
      commissionCents: commissionMarketplace,
      vendeurCents: prix - commissionMarketplace,
    },
    directe: {
      tauxPct: taux.directPct,
      commissionCents: commissionDirecte,
      vendeurCents: prix - commissionDirecte,
    },
    gainDirectCents: commissionMarketplace - commissionDirecte,
  };
}

export type EtapeParcours = {
  id: string;
  titre: string;
  texte: string;
  href: string;
  libelleLien: string;
};

/** Le parcours tremplin en 4 étapes, chacune vers une vraie page. */
export const ETAPES_PARCOURS: EtapeParcours[] = [
  {
    id: "decouvrir",
    titre: "Découvrir et acheter",
    texte:
      "Vous arrivez par « Les plus vendues », un clic ouvre la fiche, puis toute la vitrine du vendeur : prix, avis, favoris, message direct.",
    href: "/#plus-vendues",
    libelleLien: "Voir les plus vendues",
  },
  {
    id: "basculer",
    titre: "Basculer vendeur en 1 clic",
    texte:
      "Le même compte devient boutique : vos favoris, vos commandes et vos messages sont conservés. Il suffit du nom de votre boutique et de votre SIRET.",
    href: "/inscription",
    libelleLien: "Ouvrir ma vitrine",
  },
  {
    id: "vendre",
    titre: "Vendre, et amener vos clients",
    texte:
      "Marketplace pour être découvert, lien de partage et QR code pour vos propres clients : la source de chaque commande est tracée, et le taux direct récompense ceux que vous amenez.",
    href: "/tarifs",
    libelleLien: "Voir la commission",
  },
  {
    id: "envol",
    titre: "Choisir votre envol",
    texte:
      "Quand votre activité est prête, trois portes : domaine propre, duplicata, ou migration avec vos données. Jamais enfermé, dès le premier jour.",
    href: "/tremplin#portes",
    libelleLien: "Explorer les trois portes",
  },
];

export type PorteSortie = {
  id: "independance" | "duplicata" | "migration";
  titre: string;
  accroche: string;
  pourQui: string;
  vousGardez: string[];
  aSavoir: string;
};

/**
 * Les trois portes « jamais enfermé ». Textes volontairement précis sur
 * les limites : activation du domaine après vérification manuelle du
 * DNS, demande de sortie traitée avec le vendeur (rien d'automatique,
 * aucune suppression automatique), avis et messagerie qui restent sur
 * Envolia en cas de migration externe.
 */
export const PORTES_SORTIE: PorteSortie[] = [
  {
    id: "independance",
    titre: "Indépendance totale",
    accroche: "Votre boutique autonome, sur votre propre domaine.",
    pourQui:
      "Pour qui a construit sa clientèle et veut gérer seul son image, son trafic et ses données.",
    vousGardez: [
      "Votre catalogue, vos prix et vos stocks (exports JSON et CSV)",
      "Vos commandes et vos clients, exportables à tout moment",
      "Votre nom de domaine et votre marque, qui vous appartiennent",
    ],
    aSavoir:
      "Vous enregistrez votre domaine et branchez les enregistrements DNS indiqués ; l'activation se fait après vérification manuelle, pas de façon instantanée et automatique. La demande de sortie est traitée avec vous : rien n'est fermé ni supprimé automatiquement.",
  },
  {
    id: "duplicata",
    titre: "Duplicata",
    accroche: "Votre vitrine Envolia et son clone sur votre domaine, en même temps.",
    pourQui:
      "Pour qui veut construire sa marque chez soi sans perdre la découverte et les clients de la marketplace.",
    vousGardez: [
      "Votre vitrine Envolia, ses avis et sa place dans « Les plus vendues »",
      "La même boutique sur votre domaine propre, un seul catalogue à gérer",
      "Le taux direct réduit sur les ventes venues de votre domaine, de votre lien de partage ou de votre QR code",
    ],
    aSavoir:
      "Le domaine s'enregistre dans votre tableau de bord avec les instructions DNS ; l'activation suit une vérification manuelle. La source de chaque commande (marketplace ou directe) est tracée, c'est elle qui détermine le taux appliqué.",
  },
  {
    id: "migration",
    titre: "Migration externe",
    accroche: "Partir vers un autre hébergeur ou CMS, avec vos données.",
    pourQui:
      "Pour qui préfère un outil externe (par exemple Shopify ou WooCommerce) et ne veut pas repartir de zéro.",
    vousGardez: [
      "Export complet JSON : produits, variantes, prix, stocks, commandes, clients, codes promo, thème et blocs de vitrine",
      "Exports CSV produits et commandes, plus les formats d'import Shopify et WooCommerce",
      "La liberté de fermer votre compte ensuite, sur votre confirmation explicite",
    ],
    aSavoir:
      "En toute transparence : les avis et la messagerie restent sur Envolia et ne font pas partie des exports. La demande est suivie et traitée avec vous, aucune suppression n'est automatique.",
  },
];

/** Ce qui est déjà réel et utilisable aujourd'hui. */
export const DEJA_REEL: string[] = [
  "Découverte par « Les plus vendues » : fiche produit, puis vitrine complète du vendeur, avis, favoris et messagerie client-vendeur",
  "Bascule client → vendeur en 1 clic, même compte : favoris, commandes et messages conservés",
  "Building de vitrine en glisser-déposer, designs préfaits, import CSV ou Etsy en brouillon à relire avant publication",
  "Badge « SIRET vérifié » (contrôle de la clé Luhn du numéro déclaré)",
  "Partage et QR code de boutique, source de chaque commande tracée (marketplace ou directe)",
  "Conseils vendeur et statistiques calculés sur vos données réelles",
  "Exports réels : JSON complet, CSV produits/commandes, formats Shopify et WooCommerce",
  "Enregistrement d'un domaine propre avec instructions DNS, et demande de sortie suivie dans le tableau de bord",
  "Simulateur d'incubation en lecture seule : score transparent et micro-avance indicative, sans engagement",
];

/** Ce qui est en préparation, dit sans détour. */
export const EN_PREPARATION: string[] = [
  "Paiements réels : la phase pilote fonctionne en simulation, aucun argent réel ne circule pour l'instant ; l'ouverture se fera via Stripe Connect (France)",
  "Activation d'un domaine propre : après branchement DNS par le vendeur et vérification manuelle par Envolia, pas en un clic automatique",
  "Financement réel : seulement après une période de validation des ventes, financé par les commissions déjà encaissées et après validation juridique ; aujourd'hui, seul le simulateur existe, ce n'est ni une offre de crédit ni une promesse",
  "Élargissement du duplicata à d'autres usages (particuliers, écoles, restaurants) : un horizon, pas une offre disponible",
];

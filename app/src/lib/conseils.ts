import { lireBlocs } from "./blocs";
import { prisma } from "./prisma";

/**
 * Conseils vendeur du back-office : uniquement calculés sur les données
 * réelles de la boutique (produits, commandes, avis, messages, réglages).
 * Aucun chiffre inventé, aucune « vue » fictive : chaque conseil pointe
 * vers l'action qui le résout. Maximum 6 affichés, triés par priorité.
 */

export type Conseil = {
  id: string;
  titre: string;
  explication: string;
  lien: string;
  libelleLien: string;
  priorite: number;
};

export type EntreeConseils = {
  slug: string;
  fraisPortCents: number;
  francoSeuilCents: number | null;
  politiqueRetours: string | null;
  theme: unknown;
  produits: {
    nom: string;
    publie: boolean;
    photos: string[];
    description: string | null;
    stock: number;
    createdAt: Date;
  }[];
  codePromoActif: boolean;
  messagesNonLus: number;
  /** Avis de moins de 4 étoiles reçus ces 30 derniers jours. */
  avisNegatifsRecents: number;
  commandesPayees: number;
  maintenant?: Date;
};

const JOUR = 24 * 60 * 60 * 1000;

export function genererConseils(e: EntreeConseils): Conseil[] {
  const conseils: Conseil[] = [];
  const maintenant = e.maintenant ?? new Date();
  const publies = e.produits.filter((p) => p.publie);
  const brouillons = e.produits.filter((p) => !p.publie);
  const ajouter = (c: Conseil) => conseils.push(c);

  if (e.messagesNonLus > 0) {
    ajouter({
      id: "messages-non-lus",
      titre: `${e.messagesNonLus} message${e.messagesNonLus > 1 ? "s" : ""} client sans réponse`,
      explication:
        "Un client qui attend une réponse achète rarement. Répondez vite, même brièvement.",
      lien: "/dashboard/messages",
      libelleLien: "Lire mes messages",
      priorite: 100,
    });
  }

  if (publies.length === 0) {
    ajouter(
      e.produits.length === 0
        ? {
            id: "aucun-produit",
            titre: "Ajoutez vos premiers produits",
            explication:
              "Votre vitrine est vide : créez un produit ou importez votre catalogue depuis Etsy ou un fichier CSV.",
            lien: "/dashboard/produits/importer",
            libelleLien: "Importer mes produits",
            priorite: 95,
          }
        : {
            id: "aucun-publie",
            titre: "Publiez vos produits en brouillon",
            explication: `Vous avez ${brouillons.length} brouillon${brouillons.length > 1 ? "s" : ""} invisible${brouillons.length > 1 ? "s" : ""} pour les clients. Un clic sur « Publier » et ils sont en vente.`,
            lien: "/dashboard/produits",
            libelleLien: "Publier mes produits",
            priorite: 95,
          },
    );
  }

  const stockFaible = publies.filter((p) => p.stock <= 2);
  if (stockFaible.length > 0) {
    ajouter({
      id: "stock-faible",
      titre: `Stock faible sur ${stockFaible.length} produit${stockFaible.length > 1 ? "s" : ""} publié${stockFaible.length > 1 ? "s" : ""}`,
      explication: `${stockFaible.slice(0, 3).map((p) => `« ${p.nom} » (${p.stock})`).join(", ")} : réassortissez ou ajustez le stock pour ne pas perdre de ventes.`,
      lien: "/dashboard/produits",
      libelleLien: "Gérer mes stocks",
      priorite: 85,
    });
  }

  const sansPhoto = publies.filter((p) => p.photos.length === 0);
  if (sansPhoto.length > 0) {
    ajouter({
      id: "sans-photo",
      titre: `${sansPhoto.length} produit${sansPhoto.length > 1 ? "s" : ""} publié${sansPhoto.length > 1 ? "s" : ""} sans photo`,
      explication:
        "Une carte sans image se clique beaucoup moins. Ajoutez une photo, même prise au téléphone en lumière du jour.",
      lien: "/dashboard/produits",
      libelleLien: "Ajouter des photos",
      priorite: 80,
    });
  }

  if (publies.length > 0 && brouillons.length > 0) {
    const anciens = brouillons.filter(
      (p) => maintenant.getTime() - p.createdAt.getTime() > 7 * JOUR,
    );
    ajouter({
      id: "brouillons",
      titre:
        anciens.length > 0
          ? `${anciens.length} brouillon${anciens.length > 1 ? "s" : ""} en attente depuis plus de 7 jours`
          : `${brouillons.length} produit${brouillons.length > 1 ? "s" : ""} en brouillon`,
      explication:
        "Chaque brouillon publié élargit votre vitrine et vos chances d'être trouvé dans la marketplace.",
      lien: "/dashboard/produits",
      libelleLien: "Voir mes brouillons",
      priorite: anciens.length > 0 ? 70 : 60,
    });
  }

  if (e.avisNegatifsRecents > 0) {
    ajouter({
      id: "avis-negatifs",
      titre: `${e.avisNegatifsRecents} avis récent${e.avisNegatifsRecents > 1 ? "s" : ""} en dessous de 4 étoiles`,
      explication:
        "Lisez ce qui a déçu et ajustez produit, description ou délai : les prochains clients lisent ces avis avant d'acheter.",
      lien: `/boutique/${e.slug}`,
      libelleLien: "Lire les avis de ma vitrine",
      priorite: 65,
    });
  }

  const descriptionCourte = publies.filter(
    (p) => !p.description || p.description.trim().length < 80,
  );
  if (descriptionCourte.length > 0) {
    ajouter({
      id: "descriptions-courtes",
      titre: `${descriptionCourte.length} fiche${descriptionCourte.length > 1 ? "s" : ""} produit à étoffer`,
      explication:
        "Matières, dimensions, fabrication, usage : une description de quelques lignes rassure et aide Google à vous trouver.",
      lien: "/dashboard/produits",
      libelleLien: "Compléter mes fiches",
      priorite: 55,
    });
  }

  if (e.fraisPortCents === 0 && !e.francoSeuilCents) {
    ajouter({
      id: "livraison-non-reglee",
      titre: "Vérifiez vos frais de livraison",
      explication:
        "Ils sont à 0 € sans seuil de franco : si la livraison offerte est voulue, parfait ; sinon, réglez le forfait et le franco pour ne pas la payer de votre poche.",
      lien: "/dashboard/personnalisation#livraison",
      libelleLien: "Régler la livraison",
      priorite: 50,
    });
  }

  if (!e.politiqueRetours?.trim()) {
    ajouter({
      id: "retours-absents",
      titre: "Précisez votre politique de retours",
      explication:
        "Délai, état du produit, qui paie le retour : affichée sur la vitrine, elle lève un frein d'achat fréquent.",
      lien: "/dashboard/personnalisation#livraison",
      libelleLien: "Écrire ma politique de retours",
      priorite: 45,
    });
  }

  if (publies.length > 0 && !e.codePromoActif) {
    ajouter({
      id: "aucun-code-promo",
      titre: "Créez un code promo de bienvenue",
      explication:
        "Par exemple −10 % sur la première commande : à partager sur vos réseaux et marchés pour déclencher les premiers achats.",
      lien: "/dashboard/codes-promo",
      libelleLien: "Créer un code promo",
      priorite: 40,
    });
  }

  const theme = (e.theme ?? {}) as { blocs?: unknown };
  const banniere = lireBlocs(e.theme).find((b) => b.type === "banniere");
  if (!Array.isArray(theme.blocs) || banniere?.titre === "Bienvenue dans ma boutique") {
    ajouter({
      id: "banniere-defaut",
      titre: "Personnalisez la bannière de votre vitrine",
      explication:
        "Elle affiche encore le texte par défaut. Un titre qui dit ce que vous fabriquez, ou un design préfait en un clic dans le building.",
      lien: "/dashboard/personnalisation",
      libelleLien: "Ouvrir le building",
      priorite: 35,
    });
  }

  if (publies.length > 0 && e.commandesPayees === 0) {
    ajouter({
      id: "premiere-vente",
      titre: "En route vers votre première vente",
      explication: `Partagez le lien de votre vitrine (/boutique/${e.slug}) à vos clients, sur vos réseaux et sur vos marchés : les premiers acheteurs viennent souvent de votre entourage.`,
      lien: `/boutique/${e.slug}`,
      libelleLien: "Voir ma vitrine à partager",
      priorite: 30,
    });
  }

  return conseils.sort((a, b) => b.priorite - a.priorite).slice(0, 6);
}

/** Conseils de la boutique du vendeur connecté (shopId de session). */
export async function conseilsVendeur(
  shop: {
    id: string;
    slug: string;
    fraisPortCents: number;
    francoSeuilCents: number | null;
    politiqueRetours: string | null;
    theme: unknown;
  },
  vendeurId: string,
): Promise<Conseil[]> {
  const ilY30Jours = new Date(Date.now() - 30 * JOUR);
  const [produits, promoActif, messagesNonLus, avisNegatifsRecents, commandesPayees] =
    await Promise.all([
      prisma.product.findMany({
        where: { shopId: shop.id },
        select: {
          nom: true,
          publie: true,
          photos: true,
          description: true,
          stock: true,
          createdAt: true,
        },
      }),
      prisma.promoCode.count({
        where: {
          shopId: shop.id,
          actif: true,
          OR: [{ dateExpiration: null }, { dateExpiration: { gt: new Date() } }],
        },
      }),
      prisma.message.count({
        where: {
          lu: false,
          auteurId: { not: vendeurId },
          conversation: { shopId: shop.id },
        },
      }),
      prisma.review.count({
        where: { shopId: shop.id, note: { lt: 4 }, createdAt: { gte: ilY30Jours } },
      }),
      prisma.order.count({
        where: {
          shopId: shop.id,
          statut: { in: ["payee", "payee_simulee", "expediee", "livree"] },
        },
      }),
    ]);
  return genererConseils({
    slug: shop.slug,
    fraisPortCents: shop.fraisPortCents,
    francoSeuilCents: shop.francoSeuilCents,
    politiqueRetours: shop.politiqueRetours,
    theme: shop.theme,
    produits,
    codePromoActif: promoActif > 0,
    messagesNonLus,
    avisNegatifsRecents,
    commandesPayees,
  });
}

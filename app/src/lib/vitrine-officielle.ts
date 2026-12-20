/**
 * Vitrine officielle Envolia — documentation vendeur.
 *
 * Décision du 16 déc. 2026 : les clients n'ont pas besoin de la
 * documentation sur les pourcentages ; le flux client montre les
 * produits. La documentation vendeur vit dans une vitrine officielle
 * épinglée toujours en première position du flux par défaut.
 * Elle est masquée dès qu'une recherche ou une catégorie précise est
 * active, pour ne pas polluer les résultats produits.
 *
 * Ce n'est pas une boutique en base et elle ne vend rien : ses
 * « produits » sont des sections de documentation assumées comme
 * telles, qui ouvrent les pages existantes (/tremplin, /tarifs).
 * Module pur, testable.
 */

export const HREF_VITRINE_OFFICIELLE = "/vitrine-envolia";

/** Visible en tête du flux par défaut, masquée en recherche/filtre. */
export function vitrineOfficielleVisible(
  q?: string | null,
  categorie?: string | null,
): boolean {
  return !q?.trim() && !categorie?.trim();
}

export type SectionDocumentation = {
  id: string;
  titre: string;
  accroche: string;
  href: string;
  libelleLien: string;
};

/** Les sections de la vitrine officielle, dans l'ordre d'affichage. */
export const SECTIONS_DOCUMENTATION: SectionDocumentation[] = [
  {
    id: "vendre",
    titre: "Vendre sur Envolia",
    accroche:
      "Ouvrez votre vitrine avec le même compte, publiez vos produits, personnalisez votre page : le parcours complet, de client à vendeur.",
    href: "/tremplin",
    libelleLien: "Découvrir le parcours",
  },
  {
    id: "tarifs",
    titre: "Tarifs et commissions",
    accroche:
      "Commission seule, aucun abonnement, aucun frais de fiche. Jamais sur les frais de port, calculée après remise. Simulateur inclus.",
    href: "/tarifs",
    libelleLien: "Voir les tarifs et simuler",
  },
  {
    id: "portes",
    titre: "Les trois portes de sortie",
    accroche:
      "Jamais enfermé : boutique autonome sur votre domaine, duplicata, ou export vers Shopify/WooCommerce.",
    href: "/tremplin#portes",
    libelleLien: "Comprendre les trois portes",
  },
  {
    id: "incubation",
    titre: "L'incubation",
    accroche:
      "À terme, un financement pour les vendeurs qui ont fait leurs preuves. Aujourd'hui, un simulateur en lecture seule : ni offre, ni promesse.",
    href: "/tremplin#incubation",
    libelleLien: "Voir le simulateur",
  },
  {
    id: "aide-vendeur",
    titre: "Questions fréquentes des vendeurs",
    accroche:
      "Coût réel, départ avec vos données, passage client à vendeur, paiements en phase pilote : les réponses franches.",
    href: "#faq-vendeur",
    libelleLien: "Lire les réponses",
  },
];

/** Validation pure d'une section modifiée depuis l'admin. */
export function validerSectionVitrine(brut: {
  titre: string; accroche: string; href: string; libelleLien: string; ordre: string;
}): { succes: true; donnees: { titre: string; accroche: string; href: string; libelleLien: string; ordre: number } } | { succes: false; erreur: string } {
  const titre = brut.titre.trim(), accroche = brut.accroche.trim(), href = brut.href.trim(), libelleLien = brut.libelleLien.trim();
  if (titre.length < 3 || titre.length > 80) return { succes: false, erreur: "Titre : 3 à 80 caractères." };
  if (accroche.length < 10 || accroche.length > 280) return { succes: false, erreur: "Accroche : 10 à 280 caractères." };
  if (!/^(\/|#|https:\/\/)/.test(href) || href.length > 300) return { succes: false, erreur: "Lien : doit commencer par /, # ou https://." };
  if (libelleLien.length < 3 || libelleLien.length > 60) return { succes: false, erreur: "Libellé du lien : 3 à 60 caractères." };
  const ordre = Number(brut.ordre);
  if (!Number.isInteger(ordre) || ordre < 0 || ordre > 99) return { succes: false, erreur: "Ordre : entier entre 0 et 99." };
  return { succes: true, donnees: { titre, accroche, href, libelleLien, ordre } };
}

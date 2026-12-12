import type { Bloc, TypeBloc } from "./blocs";

/**
 * Designs préfaits de vitrine + assistant de composition local.
 * Un design = une composition complète de blocs + un thème + une couleur,
 * applicable en un clic dans le building, puis modifiable bloc par bloc.
 * L'assistant analyse la description du vendeur (mots-clés secteur et ton)
 * sans aucune clé API externe, et ne reprend que ses propres idées :
 * aucun fait inventé, aucun faux avis, aucune fausse certification.
 */

export type Design = {
  id: string;
  nom: string;
  description: string;
  theme: "classique" | "epure" | "chaleureux";
  couleur: string;
  /** Secteurs associés, utilisés par l'assistant de composition. */
  secteurs: string[];
  blocs: (nomBoutique: string) => Bloc[];
};

let compteur = 0;
function b(
  type: TypeBloc,
  champs: Partial<Omit<Bloc, "id" | "type">> = {},
): Bloc {
  compteur += 1;
  return {
    id: `design-${compteur}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    titre: "",
    texte: "",
    imageUrl: "",
    boutonTexte: "",
    alignement: "centre",
    fond: "clair",
    taille: "normal",
    ...champs,
  };
}

export const DESIGNS: Design[] = [
  {
    id: "atelier-chaleureux",
    nom: "Atelier chaleureux",
    description: "Tons terreux, grande bannière, histoire de l'atelier mise en avant.",
    theme: "chaleureux",
    couleur: "#b4552d",
    secteurs: ["bois", "poterie", "ceramique", "cuir", "atelier", "artisanal", "bougie"],
    blocs: (nom) => [
      b("banniere", { titre: `Bienvenue chez ${nom}`, texte: "Des créations faites à la main, dans notre atelier, en petites séries.", boutonTexte: "Découvrir nos créations", fond: "couleur", taille: "grand" }),
      b("avantages", { titre: "Le fait main, en toute confiance", texte: "Fabriqué à la main | Petites séries | Expédition soignée" }),
      b("produits", { titre: "Nos créations" }),
      b("texte", { titre: "Notre atelier", texte: "Racontez ici votre parcours, vos matières et ce qui rend chaque pièce unique.", alignement: "gauche" }),
      b("image", { titre: "Dans l'atelier" }),
      b("contact", { titre: "Une question, une envie particulière ?", texte: "Écrivez-nous : les commandes personnalisées sont les bienvenues." }),
    ],
  },
  {
    id: "epure-minimal",
    nom: "Épuré minimal",
    description: "Beaucoup d'espace, typographie nette, produits au centre.",
    theme: "epure",
    couleur: "#1f2937",
    secteurs: ["minimal", "moderne", "design", "bijoux", "papeterie", "graphisme"],
    blocs: (nom) => [
      b("banniere", { titre: nom, texte: "L'essentiel, bien fait.", boutonTexte: "Voir la collection", fond: "clair", taille: "grand" }),
      b("produits", { titre: "La collection" }),
      b("texte", { titre: "Notre démarche", texte: "Des matières choisies, des formes simples, rien de superflu.", alignement: "gauche" }),
      b("avantages", { texte: "Matières durables | Fabrication soignée | Retours sous 14 jours" }),
      b("contact", { titre: "Nous écrire", texte: "Une question sur un produit ? Écrivez-nous." }),
    ],
  },
  {
    id: "marche-gourmand",
    nom: "Marché gourmand",
    description: "Couleurs appétissantes pour les produits du terroir et l'épicerie fine.",
    theme: "chaleureux",
    couleur: "#c2410c",
    secteurs: ["alimentaire", "miel", "confiture", "epicerie", "gourmand", "terroir", "chocolat", "the", "cafe", "huile", "fromage", "boulangerie", "patisserie"],
    blocs: (nom) => [
      b("banniere", { titre: `Les douceurs de ${nom}`, texte: "Des produits du terroir, préparés avec soin et de bons ingrédients.", boutonTexte: "Goûter nos spécialités", fond: "couleur", taille: "grand" }),
      b("produits", { titre: "Nos spécialités" }),
      b("avantages", { titre: "Bon et honnête", texte: "Ingrédients choisis | Préparé en petites quantités | Livraison soignée" }),
      b("texte", { titre: "Notre histoire", texte: "D'où viennent vos recettes, vos ingrédients, votre savoir-faire ?", alignement: "gauche" }),
      b("appel", { titre: "Un coffret cadeau ?", texte: "Composez votre assortiment ou demandez-nous conseil.", boutonTexte: "Nous contacter", fond: "couleur", alignement: "gauche" }),
      b("contact", { titre: "Une question ?", texte: "Allergènes, délais, commandes groupées : écrivez-nous." }),
    ],
  },
  {
    id: "beaute-naturelle",
    nom: "Beauté naturelle",
    description: "Douceur végétale pour savons, cosmétiques et soins naturels.",
    theme: "epure",
    couleur: "#4d7c5f",
    secteurs: ["beaute", "savon", "cosmetique", "soin", "naturel", "huile essentielle", "creme", "shampoing"],
    blocs: (nom) => [
      b("banniere", { titre: `${nom}, la beauté au naturel`, texte: "Des soins simples, formulés avec des ingrédients d'origine naturelle.", boutonTexte: "Découvrir nos soins", fond: "couleur", taille: "grand" }),
      b("avantages", { titre: "Nos engagements", texte: "Ingrédients naturels | Fabriqué en France | Emballages réduits" }),
      b("produits", { titre: "Nos soins" }),
      b("texte", { titre: "Notre philosophie", texte: "Expliquez vos ingrédients, vos méthodes et ce que vous refusez dans vos formules.", alignement: "gauche" }),
      b("image", { titre: "Nos ingrédients" }),
      b("contact", { titre: "Un conseil peau ?", texte: "Dites-nous votre type de peau, nous vous orienterons." }),
    ],
  },
  {
    id: "mode-accessoires",
    nom: "Mode & accessoires",
    description: "Allure éditoriale pour textile, bijoux et accessoires.",
    theme: "classique",
    couleur: "#7c3aed",
    secteurs: ["mode", "textile", "vetement", "bijoux", "accessoires", "sac", "couture", "tricot", "laine"],
    blocs: (nom) => [
      b("banniere", { titre: `La collection ${nom}`, texte: "Des pièces pensées pour durer, loin de la fast-fashion.", boutonTexte: "Voir la collection", fond: "sombre", taille: "grand" }),
      b("produits", { titre: "Nouveautés" }),
      b("image", { titre: "Porté au quotidien" }),
      b("texte", { titre: "Notre atelier", texte: "Qui coud, qui assemble, avec quelles matières ? Racontez-le.", alignement: "gauche" }),
      b("avantages", { texte: "Pièces durables | Tailles conseillées | Échange facilité" }),
      b("appel", { titre: "Une taille, une couleur ?", texte: "Certaines pièces peuvent être adaptées sur demande.", boutonTexte: "Demander", fond: "couleur", alignement: "gauche" }),
      b("contact", { titre: "Une question ?", texte: "Tailles, délais, retouches : écrivez-nous." }),
    ],
  },
  {
    id: "maison-deco",
    nom: "Maison & déco",
    description: "Ambiance cocooning pour la décoration et l'art de la maison.",
    theme: "chaleureux",
    couleur: "#92600f",
    secteurs: ["maison", "deco", "decoration", "bougie", "ceramique", "poterie", "bois", "lampe", "tapis", "coussin"],
    blocs: (nom) => [
      b("banniere", { titre: `${nom} — la maison qui vous ressemble`, texte: "Des objets déco artisanaux pour un intérieur chaleureux.", boutonTexte: "Découvrir la boutique", fond: "couleur", taille: "grand" }),
      b("image", { titre: "En situation chez vous" }),
      b("produits", { titre: "Nos pièces" }),
      b("avantages", { titre: "Pensé pour durer", texte: "Matériaux nobles | Finitions soignées | Emballage protecteur" }),
      b("texte", { titre: "Notre univers", texte: "Vos inspirations, vos matières préférées, votre façon de travailler.", alignement: "gauche" }),
      b("contact", { titre: "Un projet déco ?", texte: "Dimensions, couleurs, commande spéciale : parlons-en." }),
    ],
  },
];

/* ---------- Assistant de composition (local, sans API externe) ---------- */

const MOTS_SECTEUR: Record<string, string[]> = {
  "marche-gourmand": ["miel", "confiture", "chocolat", "epicerie", "gourmand", "terroir", "alimentaire", "the", "cafe", "huile d'olive", "fromage", "biscuit", "patisserie", "boulangerie", "sirop", "tisane"],
  "beaute-naturelle": ["savon", "cosmetique", "beaute", "soin", "creme", "shampoing", "huile essentielle", "baume", "naturel", "bio", "peau"],
  "mode-accessoires": ["bijoux", "mode", "textile", "vetement", "sac", "couture", "tricot", "laine", "accessoire", "robe", "foulard", "boucles"],
  "maison-deco": ["deco", "maison", "bougie", "ceramique", "poterie", "lampe", "coussin", "tapis", "vase", "interieur"],
  "atelier-chaleureux": ["bois", "cuir", "atelier", "menuiserie", "forge", "metal", "verre", "artisanal", "fait main", "main"],
  "epure-minimal": ["minimal", "epure", "moderne", "design", "papeterie", "graphisme", "sobre", "essentiel"],
};

const COULEURS_TON: { mots: string[]; couleur: string; libelle: string }[] = [
  { mots: ["haut de gamme", "luxe", "premium", "elegant", "raffine"], couleur: "#1f2937", libelle: "ton haut de gamme (couleur sombre et sobre)" },
  { mots: ["ecologique", "durable", "naturel", "bio", "environnement", "recycl"], couleur: "#4d7c5f", libelle: "ton écologique (vert végétal)" },
  { mots: ["familial", "enfant", "bebe", "doux", "chaleureux", "convivial"], couleur: "#c2410c", libelle: "ton familial et chaleureux (orange terracotta)" },
  { mots: ["artisanal", "tradition", "savoir-faire", "terroir", "authentique"], couleur: "#b4552d", libelle: "ton artisanal (terre cuite)" },
];

function normaliser(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export type CompositionGeneree = {
  design: Design;
  couleur: string;
  blocs: Bloc[];
  resume: string[];
};

/**
 * Génère une composition à partir de la description libre du vendeur.
 * Reprend ses phrases dans les blocs texte/bannière, choisit le design du
 * secteur détecté et ajuste la couleur selon le ton. Rien n'est publié :
 * le vendeur relit, modifie, puis enregistre lui-même.
 */
export function genererDepuisDescription(
  description: string,
  nomBoutique: string,
): CompositionGeneree {
  const texte = description.trim();
  const norm = normaliser(texte);
  const resume: string[] = [];

  let design = DESIGNS[0];
  let meilleurScore = 0;
  const secteursTrouves: string[] = [];
  for (const d of DESIGNS) {
    const mots = MOTS_SECTEUR[d.id] ?? d.secteurs;
    const trouves = mots.filter((m) => norm.includes(normaliser(m)));
    if (trouves.length > meilleurScore) {
      meilleurScore = trouves.length;
      design = d;
      secteursTrouves.length = 0;
      secteursTrouves.push(...trouves);
    }
  }
  resume.push(
    meilleurScore > 0
      ? `Secteur repéré (${secteursTrouves.join(", ")}) : design « ${design.nom} » choisi.`
      : `Aucun secteur précis repéré : design « ${design.nom} » par défaut, modifiable ci-dessous.`,
  );

  let couleur = design.couleur;
  for (const ton of COULEURS_TON) {
    if (ton.mots.some((m) => norm.includes(normaliser(m)))) {
      couleur = ton.couleur;
      resume.push(`Couleur adaptée : ${ton.libelle}.`);
      break;
    }
  }

  const blocs = design.blocs(nomBoutique);
  // Reprendre les idées du vendeur : sa première phrase en bannière,
  // sa description complète dans le bloc texte « histoire ».
  const phrases = texte.split(/(?<=[.!?])\s+/).map((p) => p.trim()).filter(Boolean);
  const banniere = blocs.find((x) => x.type === "banniere");
  if (banniere && phrases[0] && phrases[0].length <= 160) {
    banniere.texte = phrases[0];
    resume.push("Votre première phrase est reprise en bannière d'accueil.");
  }
  const blocTexte = blocs.find((x) => x.type === "texte");
  if (blocTexte && texte.length >= 30) {
    blocTexte.texte = texte.slice(0, 2000);
    resume.push("Votre description est placée dans le bloc « histoire », à relire et ajuster.");
  }
  resume.push("Relisez chaque bloc, ajoutez vos photos, puis cliquez sur Enregistrer pour publier.");
  return { design, couleur, blocs, resume };
}

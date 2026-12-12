import { imageValide } from "./images";

/**
 * Blocs de vitrine — mode « building » façon Odoo :
 * le vendeur glisse-dépose des blocs (bannière, produits, texte, image…)
 * dans sa page, les réordonne, clique dessus pour les modifier, puis enregistre.
 * La composition est stockée en JSON dans shop.theme.blocs (aucune migration).
 */

export const TYPES_BLOC = [
  "banniere",
  "produits",
  "texte",
  "image",
  "avantages",
  "appel",
  "contact",
] as const;

export type TypeBloc = (typeof TYPES_BLOC)[number];

/** Limite partagée builder + validation serveur (blocsSchema). */
export const MAX_BLOCS = 20;

export type Bloc = {
  id: string;
  type: TypeBloc;
  titre: string;
  texte: string;
  imageUrl: string;
  boutonTexte: string;
  /** Options de style (panneau d'options façon Odoo) */
  alignement: "gauche" | "centre" | "droite";
  fond: "clair" | "couleur" | "sombre";
  taille: "normal" | "grand";
};

export const CATALOGUE_BLOCS: {
  type: TypeBloc;
  nom: string;
  description: string;
}[] = [
  { type: "banniere", nom: "Bannière", description: "Grand titre d'accueil de votre boutique" },
  { type: "produits", nom: "Produits", description: "La grille de vos marchandises en vente" },
  { type: "texte", nom: "Texte", description: "Votre histoire, votre savoir-faire" },
  { type: "image", nom: "Image", description: "Une photo de votre atelier ou de vos créations" },
  { type: "avantages", nom: "Avantages", description: "Fait main, livraison, retours… en 3 points" },
  { type: "appel", nom: "Appel à l'action", description: "Un bandeau avec un bouton" },
  { type: "contact", nom: "Contact", description: "Inviter les clients à vous écrire" },
];

export function blocParDefaut(type: TypeBloc): Bloc {
  const base = { id: Math.random().toString(36).slice(2, 10), type, titre: "", texte: "", imageUrl: "", boutonTexte: "", alignement: "centre" as const, fond: "clair" as const, taille: "normal" as const };
  switch (type) {
    case "banniere":
      return { ...base, fond: "couleur" as const, taille: "grand" as const, titre: "Bienvenue dans ma boutique", texte: "Des créations artisanales, faites à la main en France.", boutonTexte: "Découvrir mes produits" };
    case "produits":
      return { ...base, titre: "Nos produits" };
    case "texte":
      return { ...base, titre: "Notre histoire", texte: "Racontez ici votre parcours, vos matières, votre passion…" };
    case "image":
      return { ...base, titre: "Dans notre atelier" };
    case "avantages":
      return { ...base, titre: "Pourquoi nous choisir", texte: "Fait main en France | Livraison soignée | Retours sous 14 jours" };
    case "appel":
      return { ...base, fond: "couleur" as const, alignement: "gauche" as const, titre: "Une envie particulière ?", texte: "Commandes personnalisées sur demande.", boutonTexte: "Nous contacter" };
    case "contact":
      return { ...base, titre: "Une question ?", texte: "Écrivez-nous, nous répondons vite." };
  }
}

export function blocsParDefaut(): Bloc[] {
  return [blocParDefaut("banniere"), blocParDefaut("produits"), blocParDefaut("texte")];
}

/** Lit les blocs depuis shop.theme ; composition par défaut si jamais enregistrée. */
export function lireBlocs(theme: unknown): Bloc[] {
  const t = (theme ?? {}) as { blocs?: unknown };
  if (!Array.isArray(t.blocs) || t.blocs.length === 0) return blocsParDefaut();
  const blocs: Bloc[] = [];
  const idsVus = new Set<string>();
  let produitsVu = false;
  for (const brut of t.blocs.slice(0, MAX_BLOCS)) {
    const b = (brut ?? {}) as Partial<Bloc>;
    if (!TYPES_BLOC.includes(b.type as TypeBloc)) continue;
    // Une seule grille produits sur la vitrine, même si d'anciennes
    // compositions enregistrées en contiennent plusieurs.
    if (b.type === "produits") {
      if (produitsVu) continue;
      produitsVu = true;
    }
    let id = typeof b.id === "string" && b.id ? b.id.slice(0, 40) : Math.random().toString(36).slice(2, 10);
    while (idsVus.has(id)) id = `${id}-${Math.random().toString(36).slice(2, 6)}`.slice(0, 40);
    idsVus.add(id);
    blocs.push({
      id,
      type: b.type as TypeBloc,
      titre: String(b.titre ?? "").slice(0, 140),
      texte: String(b.texte ?? "").slice(0, 2000),
      imageUrl: imageValide(String(b.imageUrl ?? "")) ? String(b.imageUrl ?? "") : "",
      boutonTexte: String(b.boutonTexte ?? "").slice(0, 60),
      alignement: ["gauche", "centre", "droite"].includes(b.alignement ?? "") ? b.alignement! : "centre",
      fond: ["clair", "couleur", "sombre"].includes(b.fond ?? "") ? b.fond! : "clair",
      taille: b.taille === "grand" ? "grand" : "normal",
    });
  }
  if (!blocs.some((b) => b.type === "produits")) blocs.push(blocParDefaut("produits"));
  return blocs.length ? blocs : blocsParDefaut();
}

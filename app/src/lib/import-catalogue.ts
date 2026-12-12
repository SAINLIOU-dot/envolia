import { produitSchema } from "./validation";

/**
 * Import de catalogue vendeur (CSV Envolia ou export Etsy).
 * Parsing maison, sans dépendance : guillemets, échappements (""),
 * CRLF, BOM, séparateur point-virgule ou virgule auto-détecté.
 * Chaque ligne est validée avec les mêmes règles que le formulaire
 * produit (produitSchema) ; le texte reste du texte brut, jamais du HTML.
 */

export const MAX_IMPORT_OCTETS = 2 * 1024 * 1024; // ~2 Mo
export const MAX_IMPORT_LIGNES = 500;

export type FormatImport = "envolia" | "etsy";

export type LigneImport = {
  /** Numéro de ligne dans le fichier (l'en-tête est la ligne 1). */
  ligne: number;
  nom: string;
  description: string;
  prixCents: number;
  stock: number;
  categorie: string;
  photoUrl: string;
  /** Erreurs bloquantes : la ligne ne sera pas importée. */
  erreurs: string[];
  /** Ajustements non bloquants (troncatures, stock par défaut…). */
  avertissements: string[];
};

export type AnalyseImport = {
  lignes: LigneImport[];
  /** Erreur globale (fichier illisible, colonnes introuvables…). */
  erreurGlobale?: string;
};

/** Modèle CSV Envolia téléchargeable depuis la page d'import. */
export const MODELE_CSV_ENVOLIA = [
  "nom;description;prix;stock;categorie;photo_url",
  "Savon au miel;Savon artisanal au miel d'acacia, 100 g.;8,50;20;Savons;https://exemple.fr/savon-miel.jpg",
  "Bougie parfumée;Bougie en cire de soja, parfum figue.;14,90;12;Maison;",
].join("\r\n");

/* ---------- Parser CSV ---------- */

/** Détecte le séparateur sur la ligne d'en-tête (hors guillemets). */
function detecterSeparateur(premiereLigne: string): ";" | "," | "\t" {
  let pointVirgule = 0;
  let virgule = 0;
  let tabulation = 0;
  let dansGuillemets = false;
  for (const c of premiereLigne) {
    if (c === '"') dansGuillemets = !dansGuillemets;
    else if (!dansGuillemets) {
      if (c === ";") pointVirgule++;
      else if (c === ",") virgule++;
      else if (c === "\t") tabulation++;
    }
  }
  if (tabulation > pointVirgule && tabulation > virgule) return "\t";
  return pointVirgule >= virgule ? ";" : ",";
}

/** Découpe un texte CSV en lignes de cellules (guillemets gérés). */
export function parserCsv(texte: string): string[][] {
  const propre = texte.replace(/^﻿/, "");
  const premiereLigne = propre.split(/\r\n|\r|\n/, 1)[0] ?? "";
  const separateur = detecterSeparateur(premiereLigne);
  const lignes: string[][] = [];
  let cellules: string[] = [];
  let cellule = "";
  let dansGuillemets = false;
  for (let i = 0; i < propre.length; i++) {
    const c = propre[i];
    if (dansGuillemets) {
      if (c === '"') {
        if (propre[i + 1] === '"') {
          cellule += '"';
          i++;
        } else {
          dansGuillemets = false;
        }
      } else {
        cellule += c;
      }
    } else if (c === '"' && cellule.trim() === "") {
      dansGuillemets = true;
      cellule = "";
    } else if (c === separateur) {
      cellules.push(cellule);
      cellule = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && propre[i + 1] === "\n") i++;
      cellules.push(cellule);
      cellule = "";
      lignes.push(cellules);
      cellules = [];
    } else {
      cellule += c;
    }
  }
  if (cellule !== "" || cellules.length > 0) {
    cellules.push(cellule);
    lignes.push(cellules);
  }
  // Lignes entièrement vides ignorées (fin de fichier, etc.).
  return lignes.filter((l) => l.some((c) => c.trim() !== ""));
}

/* ---------- Mapping des colonnes ---------- */

/** "Photo URL" / "photo_url" / "IMAGE1" -> "photourl" / "image1". */
function normaliserEntete(entete: string): string {
  return entete
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const ALIAS: Record<string, string[]> = {
  nom: ["nom", "name", "title", "titre", "produit", "productname", "listingtitle"],
  description: ["description", "desc", "details", "listingdescription"],
  prix: ["prix", "price", "prixeur", "priceeur", "montant"],
  stock: ["stock", "quantite", "quantity", "qty", "inventaire", "inventory"],
  categorie: ["categorie", "category", "section", "shopsection", "rayon"],
  photoUrl: ["photourl", "photo", "image", "imageurl", "image1", "img", "picture"],
  tags: ["tags", "etiquettes", "motscles", "keywords"],
  materiaux: ["materials", "materiaux", "matieres"],
};

/** Prix texte ("12,50", "12.50", "12,50 €", "$12.50") -> chaîne euros ou null. */
function prixEnEuros(brut: string): string | null {
  const propre = brut
    .trim()
    .replace(/[€$£\s]/g, "")
    .replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(propre) ? propre : null;
}

/**
 * Analyse un fichier d'import : retourne une ligne par produit avec ses
 * erreurs/avertissements, sans rien écrire en base (aperçu vendeur).
 * Le même code revalide côté serveur au moment de l'import confirmé.
 */
export function analyserImport(texte: string, format: FormatImport): AnalyseImport {
  if (new TextEncoder().encode(texte).length > MAX_IMPORT_OCTETS) {
    return { lignes: [], erreurGlobale: "Fichier trop lourd : 2 Mo maximum." };
  }
  const brut = parserCsv(texte);
  if (brut.length < 2) {
    return {
      lignes: [],
      erreurGlobale:
        "Fichier vide ou sans lignes de produits : vérifiez qu'il contient un en-tête puis une ligne par produit.",
    };
  }
  const entetes = brut[0].map(normaliserEntete);
  const colonne = (champ: string): number => {
    for (const alias of ALIAS[champ]) {
      const i = entetes.indexOf(alias);
      if (i >= 0) return i;
    }
    return -1;
  };
  const idx = {
    nom: colonne("nom"),
    description: colonne("description"),
    prix: colonne("prix"),
    stock: colonne("stock"),
    categorie: colonne("categorie"),
    photoUrl: colonne("photoUrl"),
    tags: colonne("tags"),
    materiaux: colonne("materiaux"),
  };
  if (idx.nom < 0 || idx.prix < 0) {
    return {
      lignes: [],
      erreurGlobale:
        format === "etsy"
          ? "Colonnes Etsy introuvables (TITLE et PRICE attendues) : vérifiez qu'il s'agit bien de l'export CSV de vos fiches Etsy."
          : "Colonnes introuvables : l'en-tête doit contenir au moins « nom » et « prix » (voir le modèle téléchargeable).",
    };
  }
  const donnees = brut.slice(1);
  if (donnees.length > MAX_IMPORT_LIGNES) {
    return {
      lignes: [],
      erreurGlobale: `Trop de lignes : ${donnees.length} produits, ${MAX_IMPORT_LIGNES} maximum par import. Découpez le fichier.`,
    };
  }

  const lignes: LigneImport[] = donnees.map((cellules, i) => {
    const cellule = (index: number) => (index >= 0 ? (cellules[index] ?? "").trim() : "");
    const erreurs: string[] = [];
    const avertissements: string[] = [];

    let nom = cellule(idx.nom);
    if (nom.length > 120) {
      nom = nom.slice(0, 120).trim();
      avertissements.push("Nom tronqué à 120 caractères.");
    }
    let description = cellule(idx.description);
    if (description.length > 2000) {
      description = description.slice(0, 2000).trim();
      avertissements.push("Description tronquée à 2 000 caractères.");
    }
    // Etsy : pas de catégorie libre, on prend le premier tag (ou matériau).
    let categorie = cellule(idx.categorie);
    if (!categorie && format === "etsy") {
      const source = cellule(idx.tags) || cellule(idx.materiaux);
      categorie = source.split(",")[0]?.trim() ?? "";
    }
    if (categorie.length > 60) categorie = categorie.slice(0, 60).trim();

    const prixBrut = cellule(idx.prix);
    const prix = prixEnEuros(prixBrut);
    if (prix === null) {
      erreurs.push(
        prixBrut
          ? `Prix illisible : « ${prixBrut.slice(0, 30)} » (ex. 12,50).`
          : "Prix manquant.",
      );
    }
    let stockBrut = cellule(idx.stock);
    if (!stockBrut) {
      stockBrut = "0";
      avertissements.push("Stock absent : mis à 0, à ajuster avant publication.");
    }
    const photoUrl = cellule(idx.photoUrl);
    if (photoUrl && !/^https:\/\/\S+$/.test(photoUrl)) {
      erreurs.push("Photo ignorée ou invalide : URL https://… attendue.");
    }

    // Mêmes règles que le formulaire produit (prix > 0, stock entier ≥ 0…).
    const parsed = produitSchema.safeParse({
      nom,
      description,
      prix: prix ?? "0",
      stock: stockBrut,
      categorie,
      photoUrl: /^https:\/\/\S+$/.test(photoUrl) ? photoUrl : "",
      publie: false,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const champ = String(issue.path[0] ?? "");
        if (champ === "prix" && prix === null) continue; // déjà signalé
        erreurs.push(issue.message);
      }
    }
    const d = parsed.success ? parsed.data : null;
    return {
      ligne: i + 2,
      nom: d?.nom ?? nom,
      description: d?.description ?? description,
      prixCents: d?.prix ?? 0,
      stock: d?.stock ?? 0,
      categorie: d?.categorie ?? categorie,
      photoUrl: d?.photoUrl ?? "",
      erreurs: [...new Set(erreurs)],
      avertissements,
    };
  });
  return { lignes };
}

/** Nom normalisé pour détecter les doublons exacts (casse/espaces). */
export function nomNormalise(nom: string): string {
  return nom
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

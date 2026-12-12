import {
  analyserImport,
  nomNormalise,
  type FormatImport,
  type LigneImport,
} from "./import-catalogue";
import { prisma } from "./prisma";

/**
 * Import confirmé du catalogue : re-analyse le fichier côté serveur
 * (jamais les lignes venues du client), ignore les doublons exacts de
 * nom déjà présents dans LA boutique du vendeur (shopId de session) et
 * dans le fichier lui-même, puis crée les produits en brouillon sauf
 * demande explicite de publication directe.
 */

export type RapportImport = {
  importes: number;
  publies: boolean;
  ignores: { ligne: number; nom: string; raison: string }[];
  erreurGlobale?: string;
};

/** Aperçu enrichi : doublons signalés avant confirmation. */
export async function apercuImport(
  shopId: string,
  texte: string,
  format: FormatImport,
): Promise<{ lignes: LigneImport[]; erreurGlobale?: string }> {
  const analyse = analyserImport(texte, format);
  if (analyse.erreurGlobale) return analyse;
  const existants = await nomsExistants(shopId);
  const vus = new Set<string>();
  for (const ligne of analyse.lignes) {
    if (ligne.erreurs.length > 0) continue;
    const cle = nomNormalise(ligne.nom);
    if (existants.has(cle)) {
      ligne.avertissements.push("Doublon : un produit du même nom existe déjà, il sera ignoré.");
    } else if (vus.has(cle)) {
      ligne.avertissements.push("Doublon dans le fichier : seule la première occurrence sera importée.");
    }
    vus.add(cle);
  }
  return analyse;
}

async function nomsExistants(shopId: string): Promise<Set<string>> {
  const produits = await prisma.product.findMany({
    where: { shopId },
    select: { nom: true },
  });
  return new Set(produits.map((p) => nomNormalise(p.nom)));
}

export async function importerProduits(
  shopId: string,
  texte: string,
  format: FormatImport,
  publier: boolean,
): Promise<RapportImport> {
  const analyse = analyserImport(texte, format);
  if (analyse.erreurGlobale) {
    return { importes: 0, publies: publier, ignores: [], erreurGlobale: analyse.erreurGlobale };
  }
  const existants = await nomsExistants(shopId);
  const vus = new Set<string>();
  const aCreer: LigneImport[] = [];
  const ignores: RapportImport["ignores"] = [];
  for (const ligne of analyse.lignes) {
    if (ligne.erreurs.length > 0) {
      ignores.push({ ligne: ligne.ligne, nom: ligne.nom || "(sans nom)", raison: ligne.erreurs.join(" ") });
      continue;
    }
    const cle = nomNormalise(ligne.nom);
    if (existants.has(cle)) {
      ignores.push({ ligne: ligne.ligne, nom: ligne.nom, raison: "Doublon : produit du même nom déjà dans la boutique." });
      continue;
    }
    if (vus.has(cle)) {
      ignores.push({ ligne: ligne.ligne, nom: ligne.nom, raison: "Doublon dans le fichier." });
      continue;
    }
    vus.add(cle);
    aCreer.push(ligne);
  }
  if (aCreer.length > 0) {
    await prisma.product.createMany({
      data: aCreer.map((l) => ({
        shopId,
        nom: l.nom,
        description: l.description || null,
        prixCents: l.prixCents,
        stock: l.stock,
        categorie: l.categorie || null,
        photos: l.photoUrl ? [l.photoUrl] : [],
        publie: publier,
      })),
    });
  }
  return { importes: aCreer.length, publies: publier, ignores };
}

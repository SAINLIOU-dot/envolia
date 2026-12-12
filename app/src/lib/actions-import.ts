"use server";

import { revalidatePath } from "next/cache";
import { MAX_IMPORT_OCTETS, type FormatImport, type LigneImport } from "./import-catalogue";
import { apercuImport, importerProduits, type RapportImport } from "./importer";
import { boutiqueDuVendeur } from "./actions-produits";

/**
 * Actions d'import catalogue : la boutique vient toujours de la session,
 * le fichier est re-validé côté serveur à l'aperçu ET à la confirmation.
 */

function formatValide(format: string): FormatImport | null {
  return format === "envolia" || format === "etsy" ? format : null;
}

function texteValide(texte: string): string | null {
  if (typeof texte !== "string" || !texte.trim()) return "Choisissez un fichier CSV.";
  if (new TextEncoder().encode(texte).length > MAX_IMPORT_OCTETS) {
    return "Fichier trop lourd : 2 Mo maximum.";
  }
  return null;
}

export async function actionApercuImport(
  texte: string,
  format: string,
): Promise<{ lignes: LigneImport[]; erreurGlobale?: string }> {
  const { shop } = await boutiqueDuVendeur();
  const f = formatValide(format);
  if (!f) return { lignes: [], erreurGlobale: "Format inconnu." };
  const erreur = texteValide(texte);
  if (erreur) return { lignes: [], erreurGlobale: erreur };
  return apercuImport(shop.id, texte, f);
}

export async function actionImporter(
  texte: string,
  format: string,
  publier: boolean,
): Promise<RapportImport> {
  const { shop } = await boutiqueDuVendeur();
  const f = formatValide(format);
  if (!f) return { importes: 0, publies: false, ignores: [], erreurGlobale: "Format inconnu." };
  const erreur = texteValide(texte);
  if (erreur) return { importes: 0, publies: false, ignores: [], erreurGlobale: erreur };
  const rapport = await importerProduits(shop.id, texte, f, publier === true);
  revalidatePath("/dashboard/produits");
  revalidatePath(`/boutique/${shop.slug}`);
  revalidatePath("/");
  revalidatePath("/dashboard");
  return rapport;
}

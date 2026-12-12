"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { auth } from "./auth";
import {
  creerProduit,
  modifierProduit,
  supprimerProduit,
  type DonneesProduit,
} from "./catalogue";
import { prisma } from "./prisma";
import { blocsSchema, produitSchema, themeSchema } from "./validation";
import type { EtatFormulaire } from "./actions";

/**
 * Boutique du vendeur connecté, résolue côté serveur depuis la session.
 * C'est LA barrière d'isolation : le shopId ne vient jamais du client.
 */
export async function boutiqueDuVendeur() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { shop: true },
  });
  if (!user) redirect("/connexion");
  if (!user.shop) redirect("/dashboard/devenir-vendeur");
  return { user, shop: user.shop };
}

function erreursZod(error: import("zod").ZodError): EtatFormulaire {
  const erreursChamps: Record<string, string> = {};
  for (const issue of error.issues) {
    const champ = String(issue.path[0] ?? "");
    if (champ && !erreursChamps[champ]) erreursChamps[champ] = issue.message;
  }
  return { erreur: "Vérifiez les champs du formulaire.", erreursChamps };
}

function lireProduit(formData: FormData) {
  return produitSchema.safeParse({
    nom: formData.get("nom"),
    description: formData.get("description") ?? "",
    prix: formData.get("prix"),
    stock: formData.get("stock"),
    categorie: formData.get("categorie") ?? "",
    photoUrl: formData.get("photoUrl") ?? "",
    publie: formData.get("publie") === "on",
  });
}

function versDonnees(d: {
  nom: string;
  description: string;
  prix: number;
  stock: number;
  categorie: string;
  photoUrl: string;
  publie: boolean;
}): DonneesProduit {
  return {
    nom: d.nom,
    description: d.description || null,
    prixCents: d.prix,
    stock: d.stock,
    categorie: d.categorie || null,
    photos: d.photoUrl ? [d.photoUrl] : [],
    publie: d.publie,
  };
}

function revalider(slug: string) {
  revalidatePath("/dashboard/produits");
  revalidatePath(`/boutique/${slug}`);
  revalidatePath("/");
}

export async function ajouterProduit(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = lireProduit(formData);
  if (!parsed.success) return erreursZod(parsed.error);
  await creerProduit(shop.id, versDonnees(parsed.data));
  revalider(shop.slug);
  redirect("/dashboard/produits");
}

export async function editerProduit(
  produitId: string,
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = lireProduit(formData);
  if (!parsed.success) return erreursZod(parsed.error);
  // Filtré par shopId : produit d'un autre vendeur -> introuvable (404).
  const modifie = await modifierProduit(shop.id, produitId, versDonnees(parsed.data));
  if (!modifie) notFound();
  revalider(shop.slug);
  redirect("/dashboard/produits");
}

export async function effacerProduit(produitId: string) {
  const { shop } = await boutiqueDuVendeur();
  const supprime = await supprimerProduit(shop.id, produitId);
  if (!supprime) notFound();
  revalider(shop.slug);
  redirect("/dashboard/produits");
}

export async function enregistrerTheme(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = themeSchema.safeParse({
    nom: formData.get("nom"),
    couleur: formData.get("couleur"),
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return erreursZod(parsed.error);
  // IMPORTANT : repartir du thème brut, pas de lireTheme() qui ne garde que
  // nom/couleur/ordreProduits et effacerait la composition « blocs » du
  // building à chaque enregistrement de l'apparence.
  const actuel = (shop.theme ?? {}) as Record<string, unknown>;
  await prisma.shop.update({
    where: { id: shop.id },
    data: {
      description: parsed.data.description || null,
      theme: { ...actuel, nom: parsed.data.nom, couleur: parsed.data.couleur },
    },
  });
  revalider(shop.slug);
  return { erreur: undefined };
}

/** Enregistre la composition de la vitrine (blocs glissés-déposés, mode building). */
export async function enregistrerBlocs(
  blocsBruts: unknown,
  apparence?: { nom: string; couleur: string },
): Promise<{ erreur?: string }> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = blocsSchema.safeParse(blocsBruts);
  if (!parsed.success) {
    const tropDeBlocs = Array.isArray(blocsBruts) && blocsBruts.length > 20;
    return {
      erreur: tropDeBlocs
        ? "Composition non enregistrée : 20 blocs maximum. Supprimez un bloc, puis enregistrez à nouveau."
        : "Composition non enregistrée : vérifiez les blocs, notamment les images (fichier JPEG/PNG/WebP ou URL https://…).",
    };
  }
  // Une seule grille produits : les doublons éventuels sont écartés ici aussi,
  // pour ne jamais afficher plusieurs fois catégories + grille sur la vitrine.
  let produitsVu = false;
  const blocs = parsed.data.filter((b) => {
    if (b.type !== "produits") return true;
    if (produitsVu) return false;
    produitsVu = true;
    return true;
  });
  // La grille produits est le cœur de la vitrine : toujours présente.
  if (!blocs.some((b) => b.type === "produits")) {
    blocs.push({ id: "produits-auto", type: "produits", titre: "Nos produits", texte: "", imageUrl: "", boutonTexte: "", alignement: "centre", fond: "clair", taille: "normal" });
  }
  const actuel = (shop.theme ?? {}) as Record<string, unknown>;
  // Design préfait / assistant : thème et couleur appliqués avec les blocs,
  // après validation stricte (jamais de valeur libre venue du client).
  const apparenceValide =
    apparence &&
    ["classique", "epure", "chaleureux"].includes(apparence.nom) &&
    /^#[0-9a-fA-F]{6}$/.test(apparence.couleur)
      ? { nom: apparence.nom, couleur: apparence.couleur }
      : {};
  await prisma.shop.update({
    where: { id: shop.id },
    data: { theme: { ...actuel, ...apparenceValide, blocs } },
  });
  revalider(shop.slug);
  return {};
}

/** Publie / dépublie un produit en un clic (isolation par shopId de session). */
export async function basculerPublication(produitId: string) {
  const { shop } = await boutiqueDuVendeur();
  const produit = await prisma.product.findFirst({
    where: { id: produitId, shopId: shop.id },
    select: { publie: true },
  });
  if (!produit) notFound();
  await prisma.product.updateMany({
    where: { id: produitId, shopId: shop.id },
    data: { publie: !produit.publie },
  });
  revalider(shop.slug);
  revalidatePath("/dashboard/personnalisation");
}

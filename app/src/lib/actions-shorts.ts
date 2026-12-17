"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { boutiqueDuVendeur } from "./actions-produits";
import { validerShort } from "./shorts";
import type { EtatFormulaire } from "./actions";

/**
 * Actions Shorts : publication et suppression vendeur (isolation shopId
 * stricte, identité toujours de la session), like client, compteur de vues.
 */

export async function actionPublierShort(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const lu = validerShort({
    titre: String(formData.get("titre") ?? ""),
    description: String(formData.get("description") ?? ""),
    videoUrl: String(formData.get("videoUrl") ?? ""),
    produitId: String(formData.get("produitId") ?? ""),
  });
  if (!lu.succes) return { erreur: lu.erreur };
  // Produit lié : uniquement un produit de SA boutique.
  if (lu.donnees.produitId) {
    const produit = await prisma.product.findFirst({
      where: { id: lu.donnees.produitId, shopId: shop.id },
      select: { id: true },
    });
    if (!produit) return { erreur: "Produit lié introuvable dans votre boutique." };
  }
  await prisma.short.create({ data: { shopId: shop.id, ...lu.donnees } });
  revalidatePath("/shorts");
  revalidatePath("/dashboard/shorts");
  redirect("/dashboard/shorts?publie=1");
}

export async function actionSupprimerShort(shortId: string) {
  const { shop } = await boutiqueDuVendeur();
  // deleteMany borné à sa boutique : impossible de toucher le short d'un autre.
  const r = await prisma.short.deleteMany({ where: { id: shortId, shopId: shop.id } });
  if (r.count === 0) notFound();
  revalidatePath("/shorts");
  revalidatePath("/dashboard/shorts");
}

export async function actionBasculerLikeShort(shortId: string) {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const short = await prisma.short.findUnique({ where: { id: shortId }, select: { id: true } });
  if (!short) notFound();
  const cle = { userId_shortId: { userId: session.user.id, shortId } };
  const existant = await prisma.shortLike.findUnique({ where: cle });
  if (existant) await prisma.shortLike.delete({ where: cle });
  else await prisma.shortLike.create({ data: { userId: session.user.id, shortId } });
  revalidatePath("/shorts");
}

/** Vue comptée une fois par affichage visible (appelée par le flux). */
export async function actionCompterVueShort(shortId: string) {
  await prisma.short.updateMany({ where: { id: shortId }, data: { vues: { increment: 1 } } });
}

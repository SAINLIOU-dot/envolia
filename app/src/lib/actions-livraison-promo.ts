"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { boutiqueDuVendeur } from "./actions-produits";
import type { EtatFormulaire } from "./actions";
import { expedierAvecSuivi } from "./commandes";
import { ecrirePanier, lirePanier } from "./panier";
import { prisma } from "./prisma";
import { normaliserCodePromo } from "./tarification";
import { livraisonSchema, promoSchema, suiviSchema } from "./validation";

/**
 * Actions vendeur livraison + codes promo, et application du code promo
 * au panier client. Le shopId vient toujours de la session (vendeur) ou
 * du panier (client, boutique unique) — jamais d'un champ libre.
 */

function erreursZod(error: import("zod").ZodError): EtatFormulaire {
  const erreursChamps: Record<string, string> = {};
  for (const issue of error.issues) {
    const champ = String(issue.path[0] ?? "");
    if (champ && !erreursChamps[champ]) erreursChamps[champ] = issue.message;
  }
  return { erreur: "Vérifiez les champs du formulaire.", erreursChamps };
}

/* ---------- Réglages livraison et retours ---------- */

export async function enregistrerLivraison(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = livraisonSchema.safeParse({
    fraisPort: formData.get("fraisPort") ?? "",
    francoSeuil: formData.get("francoSeuil") ?? "",
    delaiExpeditionJours: formData.get("delaiExpeditionJours") ?? "3",
    politiqueRetours: formData.get("politiqueRetours") ?? "",
  });
  if (!parsed.success) return erreursZod(parsed.error);
  await prisma.shop.update({
    where: { id: shop.id },
    data: {
      fraisPortCents: parsed.data.fraisPort,
      francoSeuilCents: parsed.data.francoSeuil,
      delaiExpeditionJours: parsed.data.delaiExpeditionJours,
      politiqueRetours: parsed.data.politiqueRetours || null,
    },
  });
  revalidatePath("/dashboard/personnalisation");
  revalidatePath(`/boutique/${shop.slug}`);
  revalidatePath("/panier");
  return { erreur: undefined };
}

/* ---------- Codes promo vendeur ---------- */

export async function listerCodesPromo(shopId: string) {
  return prisma.promoCode.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
  });
}

export async function creerCodePromo(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const { shop } = await boutiqueDuVendeur();
  const parsed = promoSchema.safeParse({
    code: formData.get("code") ?? "",
    type: formData.get("type") ?? "pourcentage",
    valeur: formData.get("valeur") ?? "",
    dateExpiration: formData.get("dateExpiration") ?? "",
    utilisationMax: formData.get("utilisationMax") ?? "",
  });
  if (!parsed.success) return erreursZod(parsed.error);
  try {
    await prisma.promoCode.create({
      data: { shopId: shop.id, ...parsed.data },
    });
  } catch {
    return {
      erreur: `Le code « ${parsed.data.code} » existe déjà dans votre boutique.`,
      erreursChamps: { code: "Code déjà utilisé dans votre boutique." },
    };
  }
  revalidatePath("/dashboard/codes-promo");
  redirect("/dashboard/codes-promo?cree=1");
}

export async function basculerCodePromo(promoId: string) {
  const { shop } = await boutiqueDuVendeur();
  const promo = await prisma.promoCode.findFirst({
    where: { id: promoId, shopId: shop.id },
    select: { actif: true },
  });
  if (!promo) notFound();
  await prisma.promoCode.updateMany({
    where: { id: promoId, shopId: shop.id },
    data: { actif: !promo.actif },
  });
  revalidatePath("/dashboard/codes-promo");
  redirect("/dashboard/codes-promo");
}

export async function supprimerCodePromo(promoId: string) {
  const { shop } = await boutiqueDuVendeur();
  const { count } = await prisma.promoCode.deleteMany({
    where: { id: promoId, shopId: shop.id },
  });
  if (count === 0) notFound();
  revalidatePath("/dashboard/codes-promo");
  redirect("/dashboard/codes-promo");
}

/* ---------- Code promo dans le panier client ---------- */

export async function appliquerCodePromo(formData: FormData) {
  const panier = await lirePanier();
  if (!panier) redirect("/panier");
  const code = normaliserCodePromo(String(formData.get("codePromo") ?? ""));
  if (!code) redirect("/panier?promo=vide");
  await ecrirePanier({ ...panier, codePromo: code });
  revalidatePath("/panier");
  redirect("/panier");
}

export async function retirerCodePromo() {
  const panier = await lirePanier();
  if (panier) {
    const { codePromo: _retire, ...reste } = panier;
    await ecrirePanier(reste);
  }
  revalidatePath("/panier");
  redirect("/panier");
}

/* ---------- Expédition avec suivi ---------- */

export async function expedierCommande(orderId: string, formData: FormData) {
  const { shop } = await boutiqueDuVendeur();
  const parsed = suiviSchema.safeParse({
    numeroSuivi: formData.get("numeroSuivi") ?? "",
    transporteur: formData.get("transporteur") ?? "",
  });
  if (!parsed.success) redirect("/dashboard/commandes?erreur=suivi");
  const ok = await expedierAvecSuivi(shop.id, orderId, parsed.data);
  if (!ok) notFound();
  revalidatePath("/dashboard/commandes");
  revalidatePath("/commandes");
  redirect("/dashboard/commandes");
}

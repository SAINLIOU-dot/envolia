"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { boutiqueDuVendeur } from "./actions-produits";
import {
  ErreurCommande,
  commandeSimulee,
  creerCommande,
  tauxCommissionPct,
  changerStatutVendeur,
} from "./commandes";
import { ecrirePanier, lirePanier, panierDetaille } from "./panier";
import { prisma } from "./prisma";
import { getStripe, stripeConfigure, urlBase } from "./stripe";

/**
 * Ajout au panier (par boutique). Si le panier contient déjà une autre
 * boutique, il est remplacé et l'utilisateur est prévenu via ?panier=remplace.
 */
export async function ajouterAuPanier(produitId: string, formData: FormData) {
  const quantite = Math.max(1, Math.min(99, Number(formData.get("quantite")) || 1));
  const produit = await prisma.product.findFirst({
    where: { id: produitId, publie: true },
    include: { shop: { select: { id: true, slug: true } } },
  });
  if (!produit) redirect("/?panier=introuvable");
  if (produit.stock === 0) redirect(`/boutique/${produit.shop.slug}/produit/${produit.id}?panier=epuise`);

  const actuel = await lirePanier();
  let remplace = false;
  let lignes = actuel?.shopId === produit.shopId ? [...actuel.lignes] : [];
  if (actuel && actuel.shopId !== produit.shopId) remplace = true;
  const ligne = lignes.find((l) => l.produitId === produitId);
  if (ligne) ligne.quantite = Math.min(produit.stock, ligne.quantite + quantite);
  else lignes.push({ produitId, quantite: Math.min(produit.stock, quantite) });

  // Changement de boutique : l'ancien code promo ne s'applique plus.
  await ecrirePanier({
    shopId: produit.shopId,
    lignes,
    ...(remplace ? {} : { codePromo: actuel?.codePromo }),
  });
  revalidatePath("/panier");
  redirect(remplace ? "/panier?remplace=1" : "/panier");
}

export async function modifierQuantite(produitId: string, formData: FormData) {
  const panier = await lirePanier();
  if (!panier) redirect("/panier");
  const quantite = Number(formData.get("quantite"));
  const lignes =
    !Number.isFinite(quantite) || quantite < 1
      ? panier.lignes.filter((l) => l.produitId !== produitId)
      : panier.lignes.map((l) =>
          l.produitId === produitId ? { ...l, quantite: Math.min(99, Math.floor(quantite)) } : l,
        );
  await ecrirePanier({ ...panier, lignes });
  revalidatePath("/panier");
  redirect("/panier");
}

export async function retirerDuPanier(produitId: string) {
  const panier = await lirePanier();
  if (panier) {
    await ecrirePanier({
      ...panier,
      lignes: panier.lignes.filter((l) => l.produitId !== produitId),
    });
  }
  revalidatePath("/panier");
  redirect("/panier");
}

/**
 * Checkout : simulation explicite sans clés Stripe, vrai Stripe Checkout
 * (Connect, application_fee = commission COMMISSION_PCT) sinon.
 */
export async function passerCommande() {
  const session = await auth();
  if (!session?.user?.id) redirect("/connexion");
  const detail = await panierDetaille();
  if (!detail || detail.lignes.length === 0) redirect("/panier");
  const lignes = detail.lignes.map((l) => ({
    produitId: l.produit.id,
    quantite: l.quantite,
  }));

  try {
    if (!stripeConfigure()) {
      await commandeSimulee({
        clientId: session.user.id,
        shopId: detail.shop.id,
        lignes,
        source: "MARKETPLACE",
        codePromo: detail.codePromo,
      });
      await ecrirePanier(null);
      revalidatePath("/commandes");
      redirect("/commandes?simulation=1");
    }

    const stripe = getStripe()!;
    if (!detail.shop.stripeAccountId || detail.shop.stripeStatut !== "actif") {
      redirect("/panier?erreur=vendeur-non-connecte");
    }
    const order = await creerCommande({
      clientId: session.user.id,
      shopId: detail.shop.id,
      lignes,
      source: "MARKETPLACE",
      modePaiement: "stripe",
      codePromo: detail.codePromo,
    });
    const pct = tauxCommissionPct();
    const coupon =
      order.remiseCents > 0
        ? await stripe.coupons.create({
            amount_off: order.remiseCents,
            currency: "eur",
            duration: "once",
            name: order.codePromo ? `Code promo ${order.codePromo}` : "Remise",
          })
        : null;
    const checkout = await stripe.checkout.sessions.create({
      mode: "payment",
      ...(coupon ? { discounts: [{ coupon: coupon.id }] } : {}),
      ...(order.fraisPortCents > 0
        ? {
            shipping_options: [
              {
                shipping_rate_data: {
                  type: "fixed_amount" as const,
                  fixed_amount: { amount: order.fraisPortCents, currency: "eur" },
                  display_name: "Livraison",
                },
              },
            ],
          }
        : {}),
      line_items: order.items.map((i) => ({
        quantity: i.quantite,
        price_data: {
          currency: "eur",
          unit_amount: i.prixCents,
          product_data: { name: i.nom },
        },
      })),
      payment_intent_data: {
        // Commission Envolia : taux non décidé, lu depuis COMMISSION_PCT.
        ...(order.commissionCents > 0
          ? { application_fee_amount: order.commissionCents }
          : {}),
        transfer_data: { destination: detail.shop.stripeAccountId! },
        metadata: { orderId: order.id },
      },
      metadata: { orderId: order.id, commissionPct: String(pct) },
      success_url: `${urlBase()}/commandes?succes=1`,
      cancel_url: `${urlBase()}/panier?annule=1`,
    });
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: checkout.id },
    });
    await ecrirePanier(null);
    redirect(checkout.url!);
  } catch (e) {
    if (e instanceof ErreurCommande) {
      redirect(`/panier?erreur=${encodeURIComponent(e.message)}`);
    }
    throw e;
  }
}

/** Onboarding Stripe Connect Express (FR) du vendeur connecté. */
export async function connecterStripe() {
  const { shop } = await boutiqueDuVendeur();
  if (!stripeConfigure()) redirect("/dashboard?stripe=simulation");
  const stripe = getStripe()!;
  let accountId = shop.stripeAccountId;
  if (!accountId) {
    const compte = await stripe.accounts.create({
      type: "express",
      country: "FR",
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      business_type: "individual",
      metadata: { shopId: shop.id },
    });
    accountId = compte.id;
    await prisma.shop.update({
      where: { id: shop.id },
      data: { stripeAccountId: accountId, stripeStatut: "en_cours" },
    });
  }
  const lien = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${urlBase()}/dashboard?stripe=reprendre`,
    return_url: `${urlBase()}/dashboard?stripe=retour`,
  });
  redirect(lien.url);
}

export async function avancerCommande(orderId: string, nouveau: "expediee" | "livree") {
  const { shop } = await boutiqueDuVendeur();
  await changerStatutVendeur(shop.id, orderId, nouveau);
  revalidatePath("/dashboard/commandes");
  redirect("/dashboard/commandes");
}

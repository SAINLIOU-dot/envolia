"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { boutiqueDuVendeur } from "./actions-produits";
import {
  ErreurCommande,
  commandeSimulee,
  creerCommande,
  tauxCommissionPourSource,
  annulerCommandePayee,
  changerStatutVendeur,
  type SourceCommande,
} from "./commandes";
import { COOKIE_SOURCE, estPartageDeLaBoutique } from "./partage";
import { ecrirePanier, lirePanier, panierDetaille } from "./panier";
import { prisma } from "./prisma";
import { getStripe, stripeConfigure, urlBase } from "./stripe";

/** Deux lignes sont identiques si produit, variante et personnalisation égaux. */
function memeLigne(
  a: { produitId: string; varianteId?: string | null; personnalisation?: string | null },
  b: { produitId: string; varianteId?: string | null; personnalisation?: string | null },
) {
  return (
    a.produitId === b.produitId &&
    (a.varianteId ?? null) === (b.varianteId ?? null) &&
    (a.personnalisation ?? null) === (b.personnalisation ?? null)
  );
}

/**
 * Ajout au panier (par boutique). Si le panier contient déjà une autre
 * boutique, il est remplacé et l'utilisateur est prévenu via ?panier=remplace.
 * Variante obligatoire si le produit en a ; personnalisation obligatoire
 * (100 caractères max) si le produit est personnalisable. Tout est
 * revalidé côté serveur, les prix sont relus en base.
 */
export async function ajouterAuPanier(produitId: string, formData: FormData) {
  const quantite = Math.max(1, Math.min(99, Number(formData.get("quantite")) || 1));
  const produit = await prisma.product.findFirst({
    where: { id: produitId, publie: true },
    include: {
      shop: { select: { id: true, slug: true } },
      variants: true,
    },
  });
  if (!produit) redirect("/?panier=introuvable");
  const fiche = `/boutique/${produit.shop.slug}/produit/${produit.id}`;

  let variante = null;
  if (produit.variants.length > 0) {
    const varianteId = String(formData.get("varianteId") ?? "");
    variante = produit.variants.find((v) => v.id === varianteId) ?? null;
    if (!variante) redirect(`${fiche}?panier=variante-requise`);
  }
  const stockDispo = variante ? variante.stock : produit.stock;
  if (stockDispo === 0) redirect(`${fiche}?panier=epuise`);

  let personnalisation: string | null = null;
  if (produit.personnalisable) {
    personnalisation = String(formData.get("personnalisation") ?? "").trim();
    if (!personnalisation) redirect(`${fiche}?panier=personnalisation-requise`);
    if (personnalisation.length > 100)
      redirect(`${fiche}?panier=personnalisation-trop-longue`);
  }

  const actuel = await lirePanier();
  let remplace = false;
  let lignes = actuel?.shopId === produit.shopId ? [...actuel.lignes] : [];
  if (actuel && actuel.shopId !== produit.shopId) remplace = true;
  const nouvelle = {
    produitId,
    varianteId: variante?.id ?? null,
    personnalisation,
    quantite: 0,
  };
  const ligne = lignes.find((l) => memeLigne(l, nouvelle));
  if (ligne) ligne.quantite = Math.min(stockDispo, ligne.quantite + quantite);
  else lignes.push({ ...nouvelle, quantite: Math.min(stockDispo, quantite) });

  // Changement de boutique : l'ancien code promo ne s'applique plus.
  await ecrirePanier({
    shopId: produit.shopId,
    lignes,
    ...(remplace ? {} : { codePromo: actuel?.codePromo }),
  });
  revalidatePath("/panier");
  revalidatePath("/", "layout");
  redirect(remplace ? "/panier?remplace=1" : "/panier");
}

export async function modifierQuantite(
  produitId: string,
  varianteId: string | null,
  personnalisation: string | null,
  formData: FormData,
) {
  const panier = await lirePanier();
  if (!panier) redirect("/panier");
  const quantite = Number(formData.get("quantite"));
  const cible = { produitId, varianteId, personnalisation };
  const lignes =
    !Number.isFinite(quantite) || quantite < 1
      ? panier.lignes.filter((l) => !memeLigne(l, cible))
      : panier.lignes.map((l) =>
          memeLigne(l, cible)
            ? { ...l, quantite: Math.min(99, Math.floor(quantite)) }
            : l,
        );
  await ecrirePanier({ ...panier, lignes });
  revalidatePath("/panier");
  revalidatePath("/", "layout");
  redirect("/panier");
}

export async function retirerDuPanier(
  produitId: string,
  varianteId: string | null = null,
  personnalisation: string | null = null,
) {
  const panier = await lirePanier();
  if (panier) {
    const cible = { produitId, varianteId, personnalisation };
    await ecrirePanier({
      ...panier,
      lignes: panier.lignes.filter((l) => !memeLigne(l, cible)),
    });
  }
  revalidatePath("/panier");
  revalidatePath("/", "layout");
  redirect("/panier");
}

/**
 * Source de la commande, résolue côté serveur :
 * 1. domaine propre actif de la boutique servant la requête -> DOMAINE ;
 * 2. sinon cookie de partage de cette boutique -> DIRECT ;
 * 3. sinon MARKETPLACE.
 * C'est elle qui décide du taux de commission (direct éventuellement
 * réduit, voir commandes.ts).
 */
async function resoudreSource(shop: {
  id: string;
  slug: string;
}): Promise<{ source: SourceCommande; sourceDetail: string | null }> {
  const hote = (await headers()).get("host")?.toLowerCase().split(":")[0];
  if (hote) {
    const domaine = await prisma.domain.findFirst({
      where: { hostname: hote, shopId: shop.id, statut: "actif", verifie: true },
      select: { hostname: true },
    });
    if (domaine) return { source: "DOMAINE", sourceDetail: domaine.hostname };
  }
  const cookie = (await cookies()).get(COOKIE_SOURCE)?.value;
  if (estPartageDeLaBoutique(cookie, shop.slug)) {
    return { source: "DIRECT", sourceDetail: "partage" };
  }
  return { source: "MARKETPLACE", sourceDetail: null };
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
    varianteId: l.variante?.id ?? null,
    personnalisation: l.personnalisation,
    quantite: l.quantite,
  }));
  const { source, sourceDetail } = await resoudreSource(detail.shop);

  try {
    if (!stripeConfigure()) {
      await commandeSimulee({
        clientId: session.user.id,
        shopId: detail.shop.id,
        lignes,
        source,
        sourceDetail,
        codePromo: detail.codePromo,
      });
      await ecrirePanier(null);
      revalidatePath("/commandes");
      revalidatePath("/", "layout");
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
      source,
      sourceDetail,
      modePaiement: "stripe",
      codePromo: detail.codePromo,
    });
    const pct = tauxCommissionPourSource(source);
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
          product_data: {
            name:
              i.nom +
              (i.varianteNom ? ` — ${i.varianteNom}` : "") +
              (i.personnalisation ? ` (« ${i.personnalisation} »)` : ""),
          },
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

/** Annulation par le vendeur : restock si paiement réel, jamais en simulation. */
export async function annulerCommandeVendeur(orderId: string) {
  const { shop } = await boutiqueDuVendeur();
  await annulerCommandePayee(orderId, shop.id);
  revalidatePath("/dashboard/commandes");
  revalidatePath("/", "layout");
  revalidatePath(`/boutique/${shop.slug}`);
  revalidatePath("/favoris");
  redirect("/dashboard/commandes");
}

export async function avancerCommande(orderId: string, nouveau: "expediee" | "livree") {
  const { shop } = await boutiqueDuVendeur();
  await changerStatutVendeur(shop.id, orderId, nouveau);
  revalidatePath("/dashboard/commandes");
  redirect("/dashboard/commandes");
}

import { NextResponse } from "next/server";
import { traiterEvenementStripe } from "@/lib/commandes";
import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/**
 * Webhook Stripe : signature vérifiée (STRIPE_WEBHOOK_SECRET), traitement
 * idempotent (voir traiterEvenementStripe). Sans clés, répond 503 :
 * le mode simulation ne passe pas par ici.
 */
export async function POST(req: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) {
    return NextResponse.json({ erreur: "Stripe non configuré" }, { status: 503 });
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ erreur: "Signature manquante" }, { status: 400 });
  }
  let event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ erreur: "Signature invalide" }, { status: 400 });
  }
  const resultat = await traiterEvenementStripe({
    id: event.id,
    type: event.type,
    data: { object: event.data.object as unknown as Record<string, unknown> },
  });
  return NextResponse.json({ recu: true, resultat });
}

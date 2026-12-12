import Stripe from "stripe";

/**
 * Stripe Connect FR — Sprint 3.
 * Sans STRIPE_SECRET_KEY, l'application fonctionne en mode simulation
 * explicite (commandes « payée (simulation) »). Dès que les clés de test
 * sont renseignées, le vrai flux Checkout + Connect prend le relais.
 * Aucune clé réelle ne doit être commitée.
 */
let client: Stripe | null | undefined;

export function stripeConfigure(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripe(): Stripe | null {
  if (client !== undefined) return client;
  const cle = process.env.STRIPE_SECRET_KEY?.trim();
  client = cle ? new Stripe(cle) : null;
  return client;
}

export function urlBase(): string {
  return (
    process.env.NEXT_PUBLIC_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}

import Stripe from 'stripe';

let stripeSingleton: Stripe | null = null;

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith('sk_'));
}

export function getStripeClient(): Stripe | null {
  if (!isStripeConfigured()) return null;
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(process.env.STRIPE_SECRET_KEY!);
  }
  return stripeSingleton;
}

export function getProPriceId(interval: 'monthly' | 'annual'): string | null {
  const id =
    interval === 'annual'
      ? process.env.STRIPE_PRICE_PRO_ANNUAL
      : process.env.STRIPE_PRICE_PRO_MONTHLY;
  return id && id.trim().length > 0 ? id.trim() : null;
}

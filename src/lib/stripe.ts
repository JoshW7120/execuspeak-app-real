import Stripe from 'stripe';

let stripeSingleton: Stripe | null = null;

export type CheckoutPlanType = 'pro_monthly' | 'pro_annual' | 'exam_pass';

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

export function getPriceIdForPlan(planType: CheckoutPlanType): string | null {
  let id: string | undefined;
  if (planType === 'exam_pass') id = process.env.STRIPE_PRICE_EXAM_PASS;
  else if (planType === 'pro_annual') id = process.env.STRIPE_PRICE_PRO_ANNUAL;
  else id = process.env.STRIPE_PRICE_PRO_MONTHLY;
  return id && id.trim().length > 0 ? id.trim() : null;
}

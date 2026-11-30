import { NextRequest, NextResponse } from 'next/server';
import { getProPriceId, getStripeClient } from '@/lib/stripe';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { interval?: 'monthly' | 'annual' };
    const interval = body.interval === 'annual' ? 'annual' : 'monthly';

    const stripe = getStripeClient();
    const priceId = getProPriceId(interval);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

    if (!stripe || !priceId) {
      return NextResponse.json(
        {
          error:
            'Stripe Checkout is ready to activate—add STRIPE_SECRET_KEY and STRIPE_PRICE_PRO_MONTHLY / STRIPE_PRICE_PRO_ANNUAL in .env.local.',
          code: 'STRIPE_NOT_CONFIGURED',
          demoUnlockUrl: `${appUrl}/app?plan=pro`,
        },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    let userId: string | undefined;
    let userEmail: string | undefined;
    let existingCustomerId: string | undefined;

    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json(
          { error: 'Please sign in first to upgrade your account.', code: 'AUTH_REQUIRED' },
          { status: 401 }
        );
      }
      userId = user.id;
      userEmail = user.email;

      const { data: profile } = await supabase
        .from('profiles')
        .select('stripe_customer_id')
        .eq('id', user.id)
        .maybeSingle();
      if (profile?.stripe_customer_id) {
        existingCustomerId = profile.stripe_customer_id;
      }
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      customer: existingCustomerId,
      customer_email: existingCustomerId ? undefined : userEmail,
      allow_promotion_codes: true,
      tax_id_collection: { enabled: true }, // Supports EU/Czech B2B VAT ID (DIČ)
      billing_address_collection: 'required',
      metadata: {
        userId: userId || '',
        interval,
      },
      subscription_data: {
        metadata: {
          userId: userId || '',
          interval,
        },
      },
      success_url: `${appUrl}/app?upgraded=1`,
      cancel_url: `${appUrl}/pricing?canceled=1`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('[API /api/stripe/checkout]', err);
    return NextResponse.json({ error: 'Unable to start checkout session.' }, { status: 500 });
  }
}

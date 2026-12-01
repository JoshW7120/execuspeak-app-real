import { NextRequest, NextResponse } from 'next/server';
import { getPriceIdForPlan, getStripeClient, type CheckoutPlanType } from '@/lib/stripe';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      interval?: 'monthly' | 'annual';
      planType?: CheckoutPlanType;
    };

    const planType: CheckoutPlanType =
      body.planType === 'exam_pass'
        ? 'exam_pass'
        : body.planType === 'pro_annual' || body.interval === 'annual'
          ? 'pro_annual'
          : 'pro_monthly';

    const stripe = getStripeClient();
    const priceId = getPriceIdForPlan(planType);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

    if (!stripe || !priceId) {
      const targetPath = planType === 'exam_pass' ? '/cambridge?plan=pro' : '/app?plan=pro';
      return NextResponse.json(
        {
          error:
            'Stripe Checkout is ready to activate—add STRIPE_SECRET_KEY and the corresponding STRIPE_PRICE_* ID in Vercel Environment Variables.',
          code: 'STRIPE_NOT_CONFIGURED',
          demoUnlockUrl: `${appUrl}${targetPath}`,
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

    const isOneTime = planType === 'exam_pass';
    const successPath = isOneTime ? '/cambridge?upgraded=1' : '/app?upgraded=1';

    const session = await stripe.checkout.sessions.create({
      mode: isOneTime ? 'payment' : 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      customer: existingCustomerId,
      customer_email: existingCustomerId ? undefined : userEmail,
      allow_promotion_codes: true,
      tax_id_collection: { enabled: true },
      billing_address_collection: 'required',
      metadata: {
        userId: userId || '',
        planType,
      },
      ...(isOneTime
        ? {}
        : {
            subscription_data: {
              metadata: {
                userId: userId || '',
                planType,
              },
            },
          }),
      success_url: `${appUrl}${successPath}`,
      cancel_url: `${appUrl}/pricing?canceled=1`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('[API /api/stripe/checkout]', err);
    return NextResponse.json({ error: 'Unable to start checkout session.' }, { status: 500 });
  }
}

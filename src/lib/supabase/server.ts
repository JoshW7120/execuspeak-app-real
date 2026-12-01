import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { FREE_LIMITS, isProPlan } from '@/lib/entitlements';
import { isGeminiConfigured } from '@/lib/gemini';
import { isStripeConfigured } from '@/lib/stripe';
import { TRIAL_COOKIE_NAME, verifySignedTrialToken } from '@/lib/trial';
import type { BetaTrialInfo, PlanTier, UserEntitlementContext } from '@/types/curriculum';

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith('http')
  );
}

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseServerConfigured()) return null;
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Ignored inside Server Components when cookies are read-only
          }
        },
      },
    }
  );
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function readActiveBetaTrial(): Promise<BetaTrialInfo | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(TRIAL_COOKIE_NAME)?.value;
    return verifySignedTrialToken(raw);
  } catch {
    return null;
  }
}

export async function getCurrentUserEntitlement(demoPlanOverride?: string): Promise<UserEntitlementContext> {
  const supabaseConfigured = isSupabaseServerConfigured();
  const stripeConfigured = isStripeConfigured();
  const geminiConfigured = isGeminiConfigured();
  const activeTrial = await readActiveBetaTrial();

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, plan, ai_turns_used')
          .eq('id', user.id)
          .maybeSingle();

        const basePlan: PlanTier =
          profile?.plan === 'pro' || profile?.plan === 'enterprise' ? profile.plan : 'free';
        const effectivePlan: PlanTier =
          isProPlan(basePlan) ? basePlan : activeTrial?.active ? 'pro' : 'free';
        const aiTurnsUsed = typeof profile?.ai_turns_used === 'number' ? profile.ai_turns_used : 0;

        return {
          userId: user.id,
          email: user.email || null,
          fullName: profile?.full_name || activeTrial?.name || null,
          plan: effectivePlan,
          aiTurnsUsed,
          aiTurnsLimit: isProPlan(effectivePlan) ? null : FREE_LIMITS.aiRoleplayTurns,
          isDemoMode: false,
          supabaseConfigured,
          stripeConfigured,
          geminiConfigured,
          trial: isProPlan(basePlan) ? null : activeTrial,
        };
      }
    }
  }

  // Active Friends & Colleagues Beta Trial Pass (works seamlessly even without Supabase accounts)
  if (activeTrial?.active) {
    return {
      userId: null,
      email: activeTrial.email,
      fullName: activeTrial.name,
      plan: 'pro',
      aiTurnsUsed: 0,
      aiTurnsLimit: null,
      isDemoMode: false,
      supabaseConfigured,
      stripeConfigured,
      geminiConfigured,
      trial: activeTrial,
    };
  }

  // Interactive Preview Mode (unauthenticated visitor or local setup without Supabase keys)
  const allowDemoProQuery =
    !supabaseConfigured && process.env.DISABLE_DEMO_PRO_QUERY !== 'true';
  const previewPlan: PlanTier =
    allowDemoProQuery && (demoPlanOverride === 'pro' || demoPlanOverride === 'enterprise')
      ? 'pro'
      : 'free';

  return {
    userId: null,
    email: null,
    fullName: null,
    plan: previewPlan,
    aiTurnsUsed: 0,
    aiTurnsLimit: isProPlan(previewPlan) ? null : FREE_LIMITS.aiRoleplayTurns,
    isDemoMode: true,
    supabaseConfigured,
    stripeConfigured,
    geminiConfigured,
    trial: null,
  };
}

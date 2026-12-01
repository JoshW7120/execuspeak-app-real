import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient, getCurrentUserEntitlement } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      rating?: number;
      pathway?: string;
      favoriteFeature?: string;
      fairPrice?: string;
      notes?: string;
      name?: string;
      email?: string;
    };

    const rating = Number(body.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Please select a rating from 1 to 5.' },
        { status: 400 }
      );
    }

    const entitlement = await getCurrentUserEntitlement();
    const pathway = String(body.pathway || 'both').slice(0, 60);
    const favoriteFeature = String(body.favoriteFeature || '').trim().slice(0, 120);
    const fairPrice = String(body.fairPrice || '').trim().slice(0, 80);
    const notes = String(body.notes || '').trim().slice(0, 2000);
    const name = String(body.name || entitlement.fullName || '').trim().slice(0, 80) || null;
    const email = String(body.email || entitlement.email || '').trim().slice(0, 120) || null;
    const trialCode = entitlement.trial?.code || null;

    const record = {
      rating: Math.round(rating),
      pathway,
      favorite_feature: favoriteFeature || null,
      fair_price: fairPrice || null,
      notes: notes || null,
      tester_name: name,
      tester_email: email,
      trial_code: trialCode,
      plan: entitlement.plan,
    };

    // Always log structured feedback so founder can view every response in Vercel Runtime Logs
    console.info('[ExecuSpeak Beta Feedback]', JSON.stringify(record));

    let savedToDatabase = false;
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { error } = await admin.from('beta_feedback').insert(record);
      if (error) {
        console.warn('[API /api/feedback] Supabase insert skipped:', error.message);
      } else {
        savedToDatabase = true;
      }
    }

    const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'jwhyler1988@gmail.com';

    return NextResponse.json({
      ok: true,
      savedToDatabase,
      contactEmail,
    });
  } catch (err) {
    console.error('[API /api/feedback]', err);
    return NextResponse.json(
      { error: 'Unable to submit feedback right now.' },
      { status: 500 }
    );
  }
}

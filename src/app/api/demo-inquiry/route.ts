import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      company?: string;
      preferredTrack?: string;
      notes?: string;
    };

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 160);
    const company = String(body.company || '').trim().slice(0, 180);
    const preferredTrack = String(body.preferredTrack || 'ecommerce').trim().slice(0, 40);
    const notes = String(body.notes || '').trim().slice(0, 1000);

    if (!name || !email || !company) {
      return NextResponse.json(
        { error: 'Please provide your Name & Role, Work Email, and Company & Team Size.' },
        { status: 400 }
      );
    }

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid work email address.' }, { status: 400 });
    }

    let persisted = false;
    const client = createSupabaseAdminClient() || (await createSupabaseServerClient());
    if (client) {
      const { error } = await client.from('corporate_inquiries').insert({
        name_role: name,
        work_email: email,
        company_team: company,
        preferred_track: preferredTrack,
        notes,
      });
      if (!error) persisted = true;
      else console.error('[API /api/demo-inquiry] Supabase insert error:', error.message);
    }

    return NextResponse.json({
      ok: true,
      persisted,
      contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'jwhyler1988@gmail.com',
      message: persisted
        ? 'Your corporate demo inquiry has been recorded. We will respond within one business day.'
        : 'Inquiry validated! Connect Supabase to store leads automatically, or use the direct email option below.',
    });
  } catch (err) {
    console.error('[API /api/demo-inquiry]', err);
    return NextResponse.json({ error: 'Could not submit inquiry right now.' }, { status: 500 });
  }
}

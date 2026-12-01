import { NextRequest, NextResponse } from 'next/server';
import { polishExecutiveEmail } from '@/lib/gemini-suites';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      draft?: string;
      tone?: 'diplomatic' | 'board' | 'escalation' | 'concise';
      channel?: 'email' | 'slack';
    };

    const draft = String(body.draft || '').trim();
    if (draft.length < 10 || draft.length > 3500) {
      return NextResponse.json(
        { error: 'Please paste a draft email or message (10–3500 characters).' },
        { status: 400 }
      );
    }

    const tone =
      body.tone === 'board' || body.tone === 'escalation' || body.tone === 'concise'
        ? body.tone
        : 'diplomatic';
    const channel = body.channel === 'slack' ? 'slack' : 'email';

    const result = await polishExecutiveEmail(draft, tone, channel);
    return NextResponse.json({ result });
  } catch (err) {
    console.error('[API /api/email-clinic]', err);
    return NextResponse.json({ error: 'Unable to polish message right now.' }, { status: 500 });
  }
}

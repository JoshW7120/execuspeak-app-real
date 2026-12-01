import { NextRequest, NextResponse } from 'next/server';
import { generateMeetingPrepScenario } from '@/lib/gemini-suites';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      notes?: string;
      trackLabel?: string;
    };

    const notes = String(body.notes || '').trim();
    if (notes.length < 10 || notes.length > 1500) {
      return NextResponse.json(
        { error: 'Please describe your upcoming meeting in 1–3 sentences (at least 10 characters).' },
        { status: 400 }
      );
    }

    const scenario = await generateMeetingPrepScenario(notes, body.trackLabel || 'Corporate Leadership');
    return NextResponse.json({ scenario });
  } catch (err) {
    console.error('[API /api/meeting-prep]', err);
    return NextResponse.json({ error: 'Could not generate meeting scenario.' }, { status: 500 });
  }
}

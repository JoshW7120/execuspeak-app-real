import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  TRIAL_COOKIE_NAME,
  createSignedTrialToken,
  isBetaTrialEnabled,
  matchBetaInviteCode,
  verifySignedTrialToken,
} from '@/lib/trial';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(TRIAL_COOKIE_NAME)?.value;
    const trial = verifySignedTrialToken(token);
    return NextResponse.json({
      enabled: isBetaTrialEnabled(),
      active: Boolean(trial?.active),
      trial,
    });
  } catch (err) {
    console.error('[API /api/trial/redeem GET]', err);
    return NextResponse.json({ enabled: isBetaTrialEnabled(), active: false, trial: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isBetaTrialEnabled()) {
      return NextResponse.json(
        { error: 'Private beta trial codes are currently paused.' },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      code?: string;
      name?: string;
      email?: string;
    };

    const rawCode = String(body.code || '').trim();
    if (!rawCode) {
      return NextResponse.json(
        { error: 'Please enter your invite code.' },
        { status: 400 }
      );
    }

    const matchedCode = matchBetaInviteCode(rawCode);
    if (!matchedCode) {
      return NextResponse.json(
        { error: 'That invite code was not recognized. Please double-check with the person who invited you.' },
        { status: 401 }
      );
    }

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 80) : null;
    const email = typeof body.email === 'string' && body.email.trim() ? body.email.trim().slice(0, 120) : null;

    const { token, info, maxAgeSeconds } = createSignedTrialToken({
      code: matchedCode,
      name,
      email,
    });

    console.info(
      '[ExecuSpeak Beta Trial Activated]',
      JSON.stringify({
        code: matchedCode,
        name: name || '(anonymous)',
        email: email || '(none)',
        daysRemaining: info.daysRemaining,
        expiresAt: info.expiresAt,
      })
    );

    const res = NextResponse.json({
      ok: true,
      trial: info,
    });

    res.cookies.set(TRIAL_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: maxAgeSeconds,
    });

    return res;
  } catch (err) {
    console.error('[API /api/trial/redeem POST]', err);
    return NextResponse.json(
      { error: 'Could not activate trial right now. Please try again.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, active: false });
  res.cookies.set(TRIAL_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}

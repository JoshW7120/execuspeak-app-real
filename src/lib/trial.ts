import crypto from 'crypto';
import type { BetaTrialInfo } from '@/types/curriculum';

export const TRIAL_COOKIE_NAME = 'execuspeak_beta_trial';
const DEFAULT_STARTER_CODE = 'FRIENDS2026';

interface SignedTrialPayload {
  code: string;
  grantedAt: string;
  expiresAt: string;
  name: string | null;
  email: string | null;
}

function getSigningSecret(): string {
  return (
    process.env.BETA_SIGNING_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.STRIPE_SECRET_KEY ||
    process.env.GEMINI_API_KEY ||
    'execuspeak-beta-trial-default-signing-secret-v1'
  );
}

/**
 * Parses configured beta invite codes from BETA_INVITE_CODES.
 * - Set BETA_INVITE_CODES="FRIENDS2026,WORKTEAM" in Vercel to customize codes.
 * - Set BETA_INVITE_CODES="OFF" (or "NONE") to disable all trial codes immediately.
 * - When unset, defaults to starter code "FRIENDS2026" so testing works out of the box.
 */
export function getConfiguredBetaCodes(): string[] {
  const raw = process.env.BETA_INVITE_CODES;
  if (raw === undefined) {
    return [DEFAULT_STARTER_CODE];
  }
  const trimmed = raw.trim();
  if (!trimmed || /^(off|none|false|disabled|0)$/i.test(trimmed)) {
    return [];
  }
  return trimmed
    .split(/[\s,;]+/)
    .map((c) => c.trim().toUpperCase())
    .filter((c) => c.length >= 3);
}

export function getBetaTrialDays(): number {
  const parsed = Number.parseInt(process.env.BETA_TRIAL_DAYS || '14', 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 14;
  return Math.min(365, parsed);
}

export function isBetaTrialEnabled(): boolean {
  return getConfiguredBetaCodes().length > 0;
}

export function matchBetaInviteCode(input: string): string | null {
  const normalized = input.trim().toUpperCase();
  if (!normalized || normalized.length > 64) return null;

  const allowed = getConfiguredBetaCodes();
  const inputBuf = Buffer.from(normalized, 'utf8');

  for (const candidate of allowed) {
    const candBuf = Buffer.from(candidate, 'utf8');
    if (
      inputBuf.length === candBuf.length &&
      crypto.timingSafeEqual(inputBuf, candBuf)
    ) {
      return candidate;
    }
  }
  return null;
}

function signBase64Payload(encoded: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
}

export function createSignedTrialToken(params: {
  code: string;
  name?: string | null;
  email?: string | null;
}): { token: string; info: BetaTrialInfo; maxAgeSeconds: number } {
  const days = getBetaTrialDays();
  const now = Date.now();
  const expiresMs = now + days * 24 * 60 * 60 * 1000;

  const payload: SignedTrialPayload = {
    code: params.code.trim().toUpperCase(),
    grantedAt: new Date(now).toISOString(),
    expiresAt: new Date(expiresMs).toISOString(),
    name: params.name ? params.name.trim().slice(0, 80) : null,
    email: params.email ? params.email.trim().slice(0, 120) : null,
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signBase64Payload(encoded);
  const token = `${encoded}.${signature}`;

  return {
    token,
    maxAgeSeconds: days * 24 * 60 * 60,
    info: {
      active: true,
      code: payload.code,
      grantedAt: payload.grantedAt,
      expiresAt: payload.expiresAt,
      daysRemaining: days,
      name: payload.name,
      email: payload.email,
    },
  };
}

export function verifySignedTrialToken(token: string | undefined | null): BetaTrialInfo | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signBase64Payload(encoded);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<SignedTrialPayload>;

    if (!parsed.code || !parsed.expiresAt || !parsed.grantedAt) return null;

    // Instant kill-switch: if the founder removes a code or sets BETA_INVITE_CODES=OFF,
    // previously issued tokens for that code deactivate immediately.
    const activeCodes = getConfiguredBetaCodes();
    if (!activeCodes.includes(parsed.code.toUpperCase())) {
      return null;
    }

    const expiresMs = Date.parse(parsed.expiresAt);
    if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
      return null;
    }

    const daysRemaining = Math.max(
      1,
      Math.ceil((expiresMs - Date.now()) / (24 * 60 * 60 * 1000))
    );

    return {
      active: true,
      code: parsed.code.toUpperCase(),
      grantedAt: parsed.grantedAt,
      expiresAt: parsed.expiresAt,
      daysRemaining,
      name: typeof parsed.name === 'string' ? parsed.name : null,
      email: typeof parsed.email === 'string' ? parsed.email : null,
    };
  } catch {
    return null;
  }
}

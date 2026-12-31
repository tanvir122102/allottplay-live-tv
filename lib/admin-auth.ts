import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = 'live_tv_admin_session';
const secret = process.env.ADMIN_SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-change-me');
if (process.env.NODE_ENV === 'production' && secret.length < 32) throw new Error('ADMIN_SESSION_SECRET must be at least 32 characters in production');

type SessionPayload = { sub: string; exp: number };

function sign(value: string) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function safeEqual(a: string, b: string) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}

export function verifyPassword(password: string) {
  // Normalize common shell-escaping artifacts before parsing:
  // strip surrounding quotation marks and literal backslashes that may have
  // been introduced when the env var was set through a shell or dashboard.
  const stored = normalizeHash(process.env.ADMIN_PASSWORD_HASH);
  const [scheme, salt, key] = stored.split('$');

  if (scheme !== 'scrypt' || !salt || !key) {
    return false;
  }

  // key length in bytes = hex string length / 2
  const keyLenBytes = key.length / 2;
  const derived = crypto.scryptSync(password, salt, keyLenBytes).toString('hex');

  return safeEqual(derived, key);
}

/**
 * Normalize a stored admin password hash. Tolerates shell-escaping
 * artifacts (literal backslashes, surrounding quotes) while never
 * exposing the hash itself.
 */
export function normalizeHash(raw: string | undefined): string {
  return (raw || '')
    .trim()
    .replace(/^"|"$/g, '')
    .replace(/\\/g, '');
}

/**
 * Safe boolean-only status of the configured password hash.
 * Never returns the hash, salt, or key.
 */
export function passwordHashStatus(): { present: boolean; formatOk: boolean } {
  const stored = normalizeHash(process.env.ADMIN_PASSWORD_HASH);
  if (!stored) return { present: false, formatOk: false };
  const [scheme, salt, key] = stored.split('$');
  return {
    present: true,
    formatOk: scheme === 'scrypt' && !!salt && !!key && salt.length === 32 && key.length === 64,
  };
}

export function createSession() {
  const payload: SessionPayload = { sub: 'admin', exp: Date.now() + 1000 * 60 * 60 * 12 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${sign(encoded)}`;
}

export function verifySession(token?: string | null) {
  if (!token) return false;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature || !safeEqual(sign(encoded), signature)) return false;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString()) as SessionPayload;
    return payload.sub === 'admin' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAdmin() {
  const store = await cookies();
  return verifySession(store.get(COOKIE)?.value);
}

export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error('UNAUTHORIZED');
}

export const adminCookieName = COOKIE;
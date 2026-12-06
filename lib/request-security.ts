import { NextResponse } from 'next/server';

const CANONICAL_ORIGIN = 'https://7kb896.bot-keep.xyz';

const ALLOWED_ORIGINS = new Set<string>([CANONICAL_ORIGIN]);

/**
 * Edge-compatible strict allow-list. Sole allowed origin, no trim-accept.
 * Only URL + Set globals. No Prisma, node:crypto, fs, or server-only deps.
 */
export function isAllowedOrigin(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  if (raw.length === 0 || raw.length > 256) return false;

  // No trim-accept: padded whitespace is rejected, never normalized-then-accepted.
  if (raw !== raw.trim()) return false;

  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }

  // Narrow loopback exception for local development only.
  // Production (Botkeep) hostname is 7kb896.bot-keep.xyz, never loopback;
  // production scheme is always https:, never http:.
  if (
    (u.hostname === 'localhost' || u.hostname === '127.0.0.1') &&
    u.protocol === 'http:' &&
    u.port === '3000' &&
    !u.username &&
    !u.password &&
    !u.search &&
    !u.hash &&
    (u.pathname === '/' || u.pathname === '') &&
    raw === u.origin
  ) {
    return true;
  }

  if (u.protocol !== 'https:') return false;
  if (u.hostname !== '7kb896.bot-keep.xyz') return false;
  if (u.port !== '') return false;
  if (u.username !== '' || u.password !== '') return false;
  if (u.pathname !== '/' && u.pathname !== '') return false;
  if (u.search !== '' || u.hash !== '') return false;

  // Canonical gate: rejects trailing-slash, path, query, fragment,
  // credentials, and explicit default ports.
  if (raw !== u.origin) return false;

  return ALLOWED_ORIGINS.has(u.origin) && u.origin === CANONICAL_ORIGIN;
}

export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');

  // Keep requests without Origin compatible with non-browser clients.
  if (!origin) return true;

  return isAllowedOrigin(origin);
}

export function rejectCrossOrigin(req: Request) {
  if (sameOrigin(req)) return null;

  return NextResponse.json(
    { error: 'Cross-origin request blocked' },
    { status: 403 }
  );
}

export function noStore(response: NextResponse) {
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
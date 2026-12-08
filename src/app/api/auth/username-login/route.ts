import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';
import { isValidUsernameLookup, normalizeUsername } from '@/lib/usernames';
import { readJsonBody } from '@/lib/readJsonBody';

const CACHE_HEADERS = { 'Cache-Control': 'private, no-store' };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: CACHE_HEADERS });
}

interface SignInResponse {
  localId?: string;
}

export async function POST(req: NextRequest) {
  const body: unknown = await readJsonBody(req, 16 * 1024);
  if (!body || typeof body !== 'object') {
    return json({ error: 'Invalid username or password.' }, 400);
  }

  const input = body as { username?: unknown; password?: unknown };
  if (typeof input.username !== 'string' || typeof input.password !== 'string') {
    return json({ error: 'Invalid username or password.' }, 400);
  }
  if (input.username.length > 128) return json({ error: 'Invalid username or password.' }, 400);

  const username = normalizeUsername(input.username);
  const password = input.password;
  if (!isValidUsernameLookup(username) || password.length === 0 || password.length > 4096) {
    return json({ error: 'Invalid username or password.' }, 400);
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return json({ error: 'Authentication is temporarily unavailable.' }, 503);

  try {
    const db = getAdminDb();
    const auth = getAdminAuth();
    const rawUsername = input.username.toLowerCase();
    const lookupNames = [...new Set([username, rawUsername])];
    let claim = null;
    for (const lookupName of lookupNames) {
      if (!isValidUsernameLookup(lookupName)) continue;
      const candidate = await db.collection('usernames').doc(lookupName).get();
      if (candidate.exists) {
        claim = candidate;
        break;
      }
    }
    const claimedUid = claim?.data()?.uid;
    const uid = claim?.exists && typeof claimedUid === 'string' && claimedUid ? claimedUid : null;
    let email: string | null = null;
    if (uid) {
      try {
        email = (await auth.getUser(uid)).email ?? null;
      } catch {
        // Use the same Firebase password-check path for stale claims and
        // unknown usernames, then return the same generic credential failure.
      }
    }
    const identityEmail = email ?? `unknown-${createHash('sha256').update(username).digest('hex')}@invalid.example`;

    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identityEmail, password, returnSecureToken: true }),
        cache: 'no-store',
        signal: AbortSignal.timeout(7000),
      },
    );

    if (!response.ok) return json({ error: 'Invalid username or password.' }, 401);

    const identity = (await response.json()) as SignInResponse;
    if (!uid || !email || identity.localId !== uid) {
      return json({ error: 'Invalid username or password.' }, 401);
    }

    const customToken = await auth.createCustomToken(uid);
    return json({ customToken });
  } catch {
    return json({ error: 'Authentication is temporarily unavailable.' }, 503);
  }
}

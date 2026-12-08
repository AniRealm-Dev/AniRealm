import { NextRequest, NextResponse } from 'next/server';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';
import { isValidUsername, normalizeUsername } from '@/lib/usernames';
import { readJsonBody } from '@/lib/readJsonBody';

const CACHE_HEADERS = { 'Cache-Control': 'private, no-store' };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: CACHE_HEADERS });
}

export async function POST(req: NextRequest) {
  const authorization = req.headers.get('Authorization')?.trim() ?? '';
  const token = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];
  if (!token) return json({ error: 'Unauthorized' }, 401);

  const body: unknown = await readJsonBody(req, 4096);
  if (!body || typeof body !== 'object' || typeof (body as { username?: unknown }).username !== 'string') {
    return json({ error: 'Invalid username.' }, 400);
  }

  const username = normalizeUsername((body as { username: string }).username);
  if (!isValidUsername(username)) return json({ error: 'Invalid username.' }, 400);

  let db: Firestore;
  let auth: Auth;
  try {
    db = getAdminDb();
    auth = getAdminAuth();
  } catch {
    return json({ error: 'Registration setup is temporarily unavailable.' }, 503);
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await auth.verifyIdToken(token, true);
  } catch {
    return json({ error: 'Unauthorized' }, 401);
  }

  const claimRef = db.collection('usernames').doc(username);
  const userRef = db.collection('users').doc(decoded.uid);
  try {
    await db.runTransaction(async (transaction) => {
      const [claim, profile, existingClaims] = await Promise.all([
        transaction.get(claimRef),
        transaction.get(userRef),
        transaction.get(db.collection('usernames').where('uid', '==', decoded.uid)),
      ]);

      if (claim.exists && claim.data()?.uid !== decoded.uid) {
        throw new Error('USERNAME_ALREADY_CLAIMED');
      }

      const priorProfile = profile.data() ?? {};
      if (existingClaims.docs.some((existingClaim) => existingClaim.id !== username)) {
        throw new Error('USERNAME_ALREADY_SET');
      }
      const priorUsername = typeof priorProfile.username === 'string'
        ? normalizeUsername(priorProfile.username)
        : '';
      if (priorUsername && priorUsername !== username && isValidUsername(priorUsername)) {
        const priorClaim = await transaction.get(db.collection('usernames').doc(priorUsername));
        if (priorClaim.exists && priorClaim.data()?.uid === decoded.uid) {
          throw new Error('USERNAME_ALREADY_SET');
        }
      }

      if (!claim.exists) transaction.create(claimRef, { uid: decoded.uid });
      transaction.set(userRef, {
        ...priorProfile,
        username,
        email: decoded.email ?? priorProfile.email ?? '',
        createdAt: priorProfile.createdAt ?? Date.now(),
      });
    });

    return json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'USERNAME_ALREADY_CLAIMED') {
      return json({ error: 'Username is already taken.', code: 'username_taken' }, 409);
    }
    if (error instanceof Error && error.message === 'USERNAME_ALREADY_SET') {
      return json({ error: 'Username is already set for this account.', code: 'username_already_set' }, 409);
    }
    return json({ error: 'Registration setup is temporarily unavailable.' }, 503);
  }
}

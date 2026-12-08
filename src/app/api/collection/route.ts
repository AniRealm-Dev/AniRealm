// Server-side collection read — used for SSR pre-population or edge workers.
// Requires a valid Firebase ID token in the Authorization header.
import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb } from '@/lib/firebaseAdmin';

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function GET(req: NextRequest) {
  const authorization = req.headers.get('Authorization')?.trim() ?? '';
  const token = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];
  if (!token) return privateJson({ error: 'Unauthorized' }, 401);

  let adminAuth: ReturnType<typeof getAdminAuth>;
  let adminDb: ReturnType<typeof getAdminDb>;
  try {
    adminAuth = getAdminAuth();
    adminDb = getAdminDb();
  } catch {
    return privateJson({ error: 'Collection service is temporarily unavailable.' }, 503);
  }

  let uid: string;
  try {
    const decoded = await adminAuth.verifyIdToken(token, true);
    uid = decoded.uid;
  } catch {
    return privateJson({ error: 'Unauthorized' }, 401);
  }

  try {
    const snap = await adminDb.collection('users').doc(uid).get();
    if (!snap.exists) return privateJson({ collection: [] });
    const collection = snap.data()?.collection;
    return privateJson({ collection: Array.isArray(collection) ? collection : [] });
  } catch {
    return privateJson({ error: 'Collection service is temporarily unavailable.' }, 503);
  }
}

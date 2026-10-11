// Server-side collection read — used for SSR pre-population or edge workers.
// Requires a valid Firebase ID token in the Authorization header.
import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { getAuth } from 'firebase-admin/auth';

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function GET(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return privateJson({ error: 'Unauthorized' }, 401);

  try {
    const decoded = await getAuth().verifyIdToken(token);
    const adminDb = getAdminDb();
    const snap    = await adminDb.collection('users').doc(decoded.uid).get();
    if (!snap.exists) return privateJson({ collection: [] });
    return privateJson({ collection: snap.data()?.collection ?? [] });
  } catch {
    return privateJson({ error: 'Invalid token' }, 401);
  }
}

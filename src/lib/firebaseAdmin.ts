// Server-only Firebase Admin helpers.
// The Admin SDK is initialized lazily so a local build/dev server can start
// even before production service-account variables have been configured.
import 'server-only';
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const ADMIN_APP_NAME = 'anirealm-admin';
const ADMIN_APP_MARKER = '__anirealmAdminApp';

export function getAdminApp(): App {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientProjectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!projectId || !clientProjectId || !clientEmail || !privateKey || projectId === 'your_project_id') {
    throw new Error(
      'Firebase Admin or client project configuration is missing.',
    );
  }
  if (projectId !== clientProjectId) {
    throw new Error('Firebase Admin and client project IDs do not match.');
  }

  // Reuse only this explicitly named app. Never bind AniRealm to whichever
  // Admin app happened to be initialized first by another module.
  const existing = getApps().find((app) => app.name === ADMIN_APP_NAME);
  if (existing) {
    const isOurApp = (existing as App & { [ADMIN_APP_MARKER]?: boolean })[ADMIN_APP_MARKER] === true;
    if (!isOurApp || existing.options.projectId !== projectId) {
      throw new Error('The initialized AniRealm Admin app is unrelated or targets a different project.');
    }
    return existing;
  }

  const app = initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
    projectId,
  }, ADMIN_APP_NAME);
  Object.defineProperty(app, ADMIN_APP_MARKER, { value: true });
  return app;
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}

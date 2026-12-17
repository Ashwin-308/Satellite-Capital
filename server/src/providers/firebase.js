import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export function createFirebaseAuth(projectId) {
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is required for Firebase authentication');

  const appName = `satcap-${projectId}`;
  const app = getApps().find((candidate) => candidate.name === appName)
    || initializeApp({ credential: applicationDefault(), projectId }, appName);
  const auth = getAuth(app);

  return {
    verifyIdToken: (idToken) => auth.verifyIdToken(idToken),
  };
}

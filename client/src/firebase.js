import { getApp, getApps, initializeApp } from '@firebase/app';
import { getAuth } from '@firebase/auth';

export const firebaseAuthEnabled = import.meta.env.VITE_AUTH_PROVIDER === 'firebase';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingConfig = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (firebaseAuthEnabled && missingConfig.length) {
  throw new Error(`Firebase client config is missing: ${missingConfig.join(', ')}`);
}

export const firebaseAuth = firebaseAuthEnabled
  ? getAuth(getApps().length ? getApp() : initializeApp(firebaseConfig))
  : null;

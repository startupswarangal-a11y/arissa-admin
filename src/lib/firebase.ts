import { firebaseConfig, firebaseConfigured } from './config';

const AUTH_URL = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
const APP_URL = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let modulesPromise: Promise<any> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadFirebase(): Promise<any> {
  if (!modulesPromise) {
    modulesPromise = (async () => {
      const appMod = await import(/* @vite-ignore */ APP_URL);
      const authMod = await import(/* @vite-ignore */ AUTH_URL);
      return { appMod, authMod };
    })();
  }
  return modulesPromise;
}

export async function exchangeCustomToken(customToken: string): Promise<string> {
  if (!firebaseConfigured) {
    throw new Error(
      'Firebase is not configured. Add your Firebase web config (VITE_FIREBASE_* env vars or src/lib/config.ts) to sign in.'
    );
  }
  const { appMod, authMod } = await loadFirebase();
  const app = appMod.getApps().length > 0 ? appMod.getApps()[0] : appMod.initializeApp(firebaseConfig);
  const auth = authMod.getAuth(app);
  const cred = await authMod.signInWithCustomToken(auth, customToken);
  return cred.user.getIdToken();
}

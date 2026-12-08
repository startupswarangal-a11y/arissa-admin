// Point the dashboard at your backend + Firebase project.
// Values are read from Vite env vars when present (VITE_API_BASE_URL, VITE_FIREBASE_*),
// otherwise the placeholders below are used.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'https://your-api-host';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

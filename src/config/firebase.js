import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

// Local testing: `npm run dev:local` sets VITE_USE_EMULATORS and talks only to the
// Firebase emulators under a demo project. Nothing reaches production.
export const USE_EMULATORS = import.meta.env.VITE_USE_EMULATORS === 'true';
export const EMULATOR_PROJECT_ID = 'demo-remquest';

// Firebase configuration from environment variables
// Note: Using Firebase for Firestore and Storage only. Auth is handled by Auth0.
const firebaseConfig = USE_EMULATORS
  ? {
      apiKey: 'demo-api-key',
      authDomain: `${EMULATOR_PROJECT_ID}.firebaseapp.com`,
      projectId: EMULATOR_PROJECT_ID,
      storageBucket: `${EMULATOR_PROJECT_ID}.appspot.com`,
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };

// Validate configuration
if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('Firebase configuration is missing. Please check your .env file.');
  console.log('Current config:', firebaseConfig);
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);

let db;
if (USE_EMULATORS) {
  // Memory cache only, so resetting the emulators never leaves stale data in the browser.
  // Use the page's hostname so a phone on the same Wi-Fi reaches the emulators too.
  const host = window.location.hostname;
  db = getFirestore(app);
  connectFirestoreEmulator(db, host, 8080);
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectStorageEmulator(getStorage(app), host, 9199);
  console.log(`🧪 Using local Firebase emulators at ${host} (project ${EMULATOR_PROJECT_ID})`);
} else {
  // Initialize Firestore with modern persistent cache API (supports multiple tabs)
  // This enables offline persistence - data is cached locally and available offline
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
    console.log('✅ Firestore initialized with persistent offline cache enabled');
    console.log('📱 Your data will be available offline!');
  } catch (error) {
    // If persistent cache fails (e.g., in private browsing), fall back to default
    console.warn('⚠️ Failed to initialize Firestore with persistent cache:', error);
    console.warn('📡 Firestore will work online only');
    db = getFirestore(app);
  }
}

export { db };
export const storage = getStorage(app);

export default app;

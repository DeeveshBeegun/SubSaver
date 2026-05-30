// firebase.config.ts
// -------------------------------------------------------
// IMPORTANT: Replace all placeholder values below with
// your actual Firebase project credentials.
// Get these from: Firebase Console → Project Settings → Your Apps
// -------------------------------------------------------

import { Platform } from 'react-native';
import { initializeApp } from 'firebase/app';
import { initializeAuth } from 'firebase/auth';
// getReactNativePersistence ships in Firebase's React Native build but is not
// surfaced by the default (web) type entrypoint, so it must be imported with a
// type suppression. It resolves correctly at runtime under Metro/React Native.
// @ts-ignore - present in @firebase/auth RN build, missing from web typings
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// IMPORTANT: replace placeholder strings with your Firebase credentials.
const firebaseConfig = {
  apiKey: "AIzaSyCcIC6EASxJqBI5zRmjT-jV12gf0a944Bc",
  authDomain: "subsaverai.firebaseapp.com",
  projectId: "subsaverai",
  storageBucket: "subsaverai.firebasestorage.app",
  messagingSenderId: "499904422175",
  appId: "1:499904422175:web:3afd9241b6a2ca1ac6102a",
  measurementId: "G-XD9P5980KW"
};


const hasPlaceholders = Object.values(firebaseConfig).some(
  v => typeof v === 'string' && v.startsWith('YOUR_')
);

let app = null as any;
let _auth: any = null;
let _db: any = null;

if (hasPlaceholders) {
  // Avoid initializing Firebase with placeholder values — log a warning and
  // export nulls so consumers can handle absence of Firebase (useful for
  // local development or missing config causing blank screens).
  // Consumers should guard against a null `auth`/`db`.
  // Do not throw here to prevent the app from crashing on startup.
  // eslint-disable-next-line no-console
  console.warn('Firebase config contains placeholders. Firebase not initialized.');
} else {
  app = initializeApp(firebaseConfig);
  try {
    _auth = Platform.OS === 'web'
      ? initializeAuth(app)
      : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
    _db = getFirestore(app);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Failed to initialize Firebase auth/firestore:', err);
    _auth = null;
    _db = null;
  }
}

export const auth = _auth;
export const db = _db;

export default app;

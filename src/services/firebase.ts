// ─────────────────────────────────────────────────────────────────────────────
// SETUP:
// 1. Go to https://console.firebase.google.com
// 2. Create project "CarbonCap"
// 3. Enable Authentication → Email/Password
// 4. Enable Firestore Database
// 5. Add a Web app → copy config values below
// 6. Replace all YOUR_* values with your actual config
// ─────────────────────────────────────────────────────────────────────────────

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyAKeLUvrMG-1Hqsd5U_KBkPQhQ8VbWSrsc",
  authDomain: "carbon-capture-app.firebaseapp.com",
  projectId: "carbon-capture-app",
  storageBucket: "carbon-capture-app.firebasestorage.app",
  messagingSenderId: "1040765617489",
  appId: "1:1040765617489:web:86d7b10f5904a942c4bf70"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
export default app;

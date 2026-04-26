import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getAuth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

// Custom AsyncStorage persistence — required because firebase/auth uses browser
// APIs (localStorage/indexedDB) by default which don't exist in React Native.
const asyncStoragePersistence = {
  type: 'LOCAL' as const,
  _isAvailable: () => Promise.resolve(true),
  _set: (key: string, value: object) =>
    AsyncStorage.setItem(key, JSON.stringify(value)),
  _get: async (key: string) => {
    const item = await AsyncStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  },
  _remove: (key: string) => AsyncStorage.removeItem(key),
  _addListener: (_key: string, _cb: unknown) => {},
  _removeListener: (_key: string, _cb: unknown) => {},
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = (() => {
  try {
    return initializeAuth(app, { persistence: asyncStoragePersistence as any });
  } catch {
    // already initialised (e.g. fast-refresh)
    return getAuth(app);
  }
})();

export const db = getFirestore(app);
export default app;

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAKeLUvrMG-1Hqsd5U_KBkPQhQ8VbWSrsc",
  authDomain: "carbon-capture-app.firebaseapp.com",
  projectId: "carbon-capture-app",
  storageBucket: "carbon-capture-app.firebasestorage.app",
  messagingSenderId: "1040765617489",
  appId: "1:1040765617489:web:86d7b10f5904a942c4bf70"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app);
export default app;


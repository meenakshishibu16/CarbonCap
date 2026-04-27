import auth from '@react-native-firebase/auth';
import { createUser } from './db';

export async function register(email: string, password: string, displayName: string) {
  const cred = await auth().createUserWithEmailAndPassword(email, password);
  await cred.user.updateProfile({ displayName });
  await createUser(cred.user.uid, email, displayName);
  return cred.user;
}

export async function login(email: string, password: string) {
  const cred = await auth().signInWithEmailAndPassword(email, password);
  return cred.user;
}

export async function logout() {
  await auth().signOut();
}

export function getCurrentUser() {
  return auth().currentUser;
}

export function onAuthStateChanged(cb: (user: any) => void) {
  return auth().onAuthStateChanged(cb);
}

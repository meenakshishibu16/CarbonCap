import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc,
  onSnapshot, query, where, orderBy, limit,
  serverTimestamp, increment, arrayUnion, setDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { Capsule, CapsuleLog, CapsuleStatus, LogEventType, User } from '../types';

export async function getCapsule(capsuleId: string): Promise<Capsule | null> {
  const snap = await getDoc(doc(db, 'capsules', capsuleId));
  if (!snap.exists()) return null;
  const d = snap.data();
  return { id: snap.id, ...d, lastRegenAt: d.lastRegenAt?.toDate() ?? null, createdAt: d.createdAt?.toDate() ?? new Date() } as Capsule;
}

export async function getUserCapsules(userId: string): Promise<Capsule[]> {
  const q = query(collection(db, 'capsules'), where('ownerId', '==', userId), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map(s => { const d = s.data(); return { id: s.id, ...d, lastRegenAt: d.lastRegenAt?.toDate() ?? null, createdAt: d.createdAt?.toDate() ?? new Date() } as Capsule; });
}

export function subscribeToCapsule(capsuleId: string, callback: (c: Capsule | null) => void) {
  return onSnapshot(doc(db, 'capsules', capsuleId), snap => {
    if (!snap.exists()) { callback(null); return; }
    const d = snap.data();
    callback({ id: snap.id, ...d, lastRegenAt: d.lastRegenAt?.toDate() ?? null, createdAt: d.createdAt?.toDate() ?? new Date() } as Capsule);
  });
}

export async function updateCapsuleStatus(capsuleId: string, status: CapsuleStatus, extra?: Partial<Capsule>) {
  await updateDoc(doc(db, 'capsules', capsuleId), { status, ...extra });
}

export async function incrementCapsuleCycles(capsuleId: string) {
  await updateDoc(doc(db, 'capsules', capsuleId), {
    cycles: increment(1), co2Absorbed: 0, lastRegenAt: serverTimestamp(), status: 'active',
  });
}

export async function logEvent(params: {
  capsuleId: string; userId: string; eventType: LogEventType;
  note?: string; previousStatus?: CapsuleStatus; newStatus?: CapsuleStatus;
}) {
  await addDoc(collection(db, 'logs'), { ...params, timestamp: serverTimestamp() });
}

export async function getCapsuleLogs(capsuleId: string): Promise<CapsuleLog[]> {
  const q = query(collection(db, 'logs'), where('capsuleId', '==', capsuleId), orderBy('timestamp', 'desc'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map(s => { const d = s.data(); return { id: s.id, ...d, timestamp: d.timestamp?.toDate() ?? new Date() } as CapsuleLog; });
}

export async function createUser(uid: string, email: string, displayName: string) {
  await setDoc(doc(db, 'users', uid), { email, displayName, assignedCapsules: [], createdAt: serverTimestamp() });
}

export async function assignCapsuleToUser(uid: string, capsuleId: string) {
  await updateDoc(doc(db, 'users', uid), { assignedCapsules: arrayUnion(capsuleId) });
}

export async function seedDemoCapsule(userId: string): Promise<string> {
  const ref = await addDoc(collection(db, 'capsules'), {
    ownerId: userId, status: 'active', co2Capacity: 500, co2Absorbed: 210,
    lastRegenAt: null, cycles: 3, nickname: 'Demo Capsule #1', createdAt: serverTimestamp(),
  });
  await assignCapsuleToUser(userId, ref.id);
  return ref.id;
}

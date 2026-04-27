import * as Location from 'expo-location';
import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 +
    Math.cos(lat1 * Math.PI/180) * Math.cos(lat2 * Math.PI/180) *
    Math.sin(dLng/2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

export interface Device {
  id: string;
  name: string;
  location: { lat: number; lng: number };
  unlock_uid: string;
  capsule_id: string;
  distance?: number;
}

export async function getNearestDevice(): Promise<Device | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission denied');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  const { latitude, longitude } = pos.coords;
  const snap = await getDocs(collection(db, 'devices'));
  if (snap.empty) return null;
  let nearest: Device | null = null;
  let minDist = Infinity;
  snap.docs.forEach(doc => {
    const data = doc.data() as Device;
    const dist = haversine(latitude, longitude, data.location.lat, data.location.lng);
    if (dist < minDist) {
      minDist = dist;
      nearest = { ...data, id: doc.id, distance: Math.round(dist) };
    }
  });
  return nearest;
}

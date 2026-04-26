import NfcManager, { NfcTech, Ndef } from 'react-native-nfc-manager';
import { Platform } from 'react-native';

export async function initNfc(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await NfcManager.start();
    }
    return await NfcManager.isSupported();
  } catch (e) {
    console.warn('NFC init failed:', e);
    return false;
  }
}

export async function isNfcEnabled(): Promise<boolean> {
  try {
    if (Platform.OS === 'ios') return true;
    return await NfcManager.isEnabled();
  } catch {
    return false;
  }
}

// Scan NFC tag and return the capsule ID stored on it.
// Write tags using the "NFC Tools" app — write a plain Text record
// containing only the capsule's Firestore document ID.
export async function scanNfcTag(): Promise<string> {
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef);
    const tag = await NfcManager.getTag();
    if (!tag?.ndefMessage?.length) throw new Error('Empty NFC tag — nothing written on it');
    const payload = tag.ndefMessage[0].payload;
    const text = Ndef.text.decodePayload(new Uint8Array(payload) as any);
    const capsuleId = text.trim();
    if (!capsuleId) throw new Error('No capsule ID found on tag');
    return capsuleId;
  } finally {
    NfcManager.cancelTechnologyRequest().catch(() => {});
  }
}

export function estimateCO2(capsule: {
  co2Absorbed: number;
  co2Capacity: number;
  lastRegenAt: Date | null;
  status: string;
}): { absorbed: number; fillPercent: number; hoursActive: number } {
  const now = new Date();
  const since = capsule.lastRegenAt ?? new Date(now.getTime() - 24 * 3600 * 1000);
  const hoursActive = Math.max(0, (now.getTime() - since.getTime()) / 3600000);
  const estimated = Math.min(capsule.co2Capacity, capsule.co2Absorbed);
  const fillPercent = Math.round((estimated / capsule.co2Capacity) * 100);
  return { absorbed: estimated, fillPercent, hoursActive: Math.round(hoursActive) };
}

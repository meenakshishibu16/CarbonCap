import { getCapsule, logEvent } from './db';
import { getCurrentUser } from './auth';
import { getNearestDevice } from './location';

export type UnlockResult = { success: true } | { success: false; reason: string };

// Set this to your ESP32's local IP address
const ESP32_BASE_URL = 'http://10.200.147.15';

export async function unlockCapsule(capsuleId: string): Promise<UnlockResult> {
  const user = getCurrentUser();
  if (!user) return { success: false, reason: 'Not logged in' };

  const capsule = await getCapsule(capsuleId);
  if (!capsule) return { success: false, reason: 'Capsule not found' };

  if (capsule.ownerId !== user.uid)
    return { success: false, reason: 'You are not authorised for this capsule' };

  if (!['active', 'full'].includes(capsule.status))
    return { success: false, reason: `Capsule is ${capsule.status} — cannot unlock right now` };

  try {
    await fetch(`${ESP32_BASE_URL}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ capsuleId, userId: user.uid }),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // ESP32 unreachable — demo mode, still log the event
    console.warn('ESP32 unreachable — running in demo mode');
  }

  await logEvent({ capsuleId, userId: user.uid, eventType: 'unlock', note: 'Unlocked via app' });
  return { success: true };
}

export async function unlockNearest(): Promise<UnlockResult> {
  const user = getCurrentUser();
  if (!user) return { success: false, reason: 'Not logged in' };
  try {
    const device = await getNearestDevice();
    if (!device) return { success: false, reason: 'No devices found nearby' };
    if (device.distance && device.distance > 50) {
      return { success: false, reason: `Nearest capsule is ${device.distance}m away — move closer` };
    }
    try {
      await fetch(`${ESP32_BASE_URL}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: device.unlock_uid, userId: user.uid }),
      });
    } catch {
      console.warn('ESP32 unreachable — demo mode');
    }
    await logEvent({
      capsuleId: device.capsule_id,
      userId: user.uid,
      eventType: 'unlock',
      note: `GPS unlock — ${device.distance}m away`,
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, reason: e.message };
  }
}

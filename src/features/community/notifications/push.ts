/**
 * push.ts — features/community/notifications
 *
 * Browser side of Web Push: support check, permission, subscribe and
 * unsubscribe this device. The subscription is sent to the API, which pushes
 * with its VAPID keys; public/community-sw.js shows the notifications.
 */

import { fetchPushKey, removePushSubscription, savePushSubscription } from '../api';

const SW_URL = '/community-sw.js';

export type PushSupport =
  | 'supported'
  | 'unsupported'
  | 'ios-needs-install'; // iPhone/iPad Safari: only works after "Add to Home Screen"

export function pushSupport(): PushSupport {
  if (typeof window === 'undefined') return 'unsupported';
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (ios && !standalone) return 'ios-needs-install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'unsupported';
  }
  return 'supported';
}

export function keyToBytes(base64: string): Uint8Array {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function registration() {
  return navigator.serviceWorker.register(SW_URL, { scope: '/' });
}

/** Current subscription of this browser, if any. */
export async function currentSubscription(): Promise<PushSubscription | null> {
  if (pushSupport() !== 'supported') return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Asks permission (from a click), subscribes this browser and registers it with the API. */
export async function enablePush(token: string): Promise<'enabled' | 'denied' | 'unavailable'> {
  if (pushSupport() !== 'supported') return 'unavailable';
  const key = await fetchPushKey();
  if (!key) return 'unavailable';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return 'denied';
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  const sub =
    existing ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(key) as BufferSource }));
  await savePushSubscription(token, sub.toJSON());
  return 'enabled';
}

export async function disablePush(token: string): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await removePushSubscription(token, sub.endpoint).catch(() => undefined);
  await sub.unsubscribe().catch(() => undefined);
}

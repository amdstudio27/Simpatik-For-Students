import { auth } from '../firebase/config';

const SUPABASE_URL = 'https://kionzmyjgcjxbzuxacfp.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_PwXclKB1-hZ6i03NEjBRmQ_JhCPSEbt';
const VAPID_PUBLIC_KEY = 'BIJShMdx7J9fxZiBjNyLsOdt5ishCYe32pU-epd1nJ8D_DZxL7dnmFBHc0yK8OeeBpQDiLY6eMyoaEkVW5S_kks';

function decodeApplicationServerKey(value: string): ArrayBuffer {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, character => character.charCodeAt(0)).buffer as ArrayBuffer;
}

export async function enablePushNotifications(studentId: string, nisn: string): Promise<void> {
  if (!window.isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
    throw new Error('Perangkat atau browser ini belum mendukung notifikasi aplikasi.');
  }

  let permission = Notification.permission;
  if (permission === 'default') permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(permission === 'denied'
      ? 'Izin notifikasi ditolak. Ubah izin situs melalui pengaturan browser.'
      : 'Izin notifikasi belum diberikan.');
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeApplicationServerKey(VAPID_PUBLIC_KEY),
    });
  }

  const firebaseUser = auth.currentUser;
  if (!firebaseUser) throw new Error('Sesi siswa tidak ditemukan. Silakan masuk kembali.');
  const firebaseToken = await firebaseUser.getIdToken();

  const response = await fetch(SUPABASE_URL + '/functions/v1/register-push', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: 'Bearer ' + firebaseToken,
    },
    body: JSON.stringify({
      app_id: 'students',
      student_id: studentId,
      nisn,
      subscription: subscription.toJSON(),
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Pendaftaran notifikasi gagal. Coba kembali.');
}

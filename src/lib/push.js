import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getApiBaseUrl } from './api';
import { getAuthHeaders } from '../store/auth';

const CHANNEL_ID = 'pengumuman';

// Dev client lama bisa belum punya native module expo-notifications.
// Push itu fitur opsional: kalau native module absen, matikan diam-diam,
// jangan crash saat boot seluruh app.
function getNotifications() {
  try {
    return require('expo-notifications');
  } catch (e) {
    if (__DEV__) console.warn('[push] expo-notifications tidak tersedia di build ini:', e?.message);
    return null;
  }
}

const Notifications = getNotifications();

// Banner tetap tampil walau app sedang dibuka.
if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

// Ambil token HP & kirim ke verse-web. Aman dipanggil berkali-kali (upsert).
export async function registerPushToken() {
  if (Platform.OS === 'web' || !Notifications) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Pengumuman & promo',
      importance: Notifications.AndroidImportance.MAX, // perlu MAX untuk heads-up
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2196F3',
    });
  }

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return null;

  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) return null;

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;

  await fetch(`${getApiBaseUrl()}/api/push/register`, {
    method: 'POST',
    headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ token, platform: Platform.OS }),
  });

  if (__DEV__) console.log('[push] token:', token);
  return token;
}

// Tap notifikasi -> buka layar tujuan (data.route dari dashboard admin).
export function listenPushTap(onRoute) {
  if (Platform.OS === 'web' || !Notifications) return () => {};

  const handle = (response) => {
    const route = response?.notification?.request?.content?.data?.route;
    if (route) onRoute(route);
  };

  Notifications.getLastNotificationResponseAsync().then((r) => r && handle(r));
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}

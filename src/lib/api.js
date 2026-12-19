import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Ambil host (IP) dari hostUri dev server Expo.
// Mengutamakan IPv4: hotspot/WiFi selalu punya IPv4 yang bisa diakses HP.
// IPv6 link-local (fe80::...%zone) sengaja diabaikan — tidak routable dari HP.
// Hostname biasa (localhost) didukung untuk mode USB/adb reverse.
function getHostFromHostUri(hostUri) {
  if (!hostUri) return null;

  // 1. IPv4 -> "192.168.0.104" (dari "192.168.0.104:8081")
  const ipv4 = hostUri.match(/(\d{1,3}\.){3}\d{1,3}/);
  if (ipv4) return ipv4[0];

  // 2. Buang port (bagian setelah ':' terakhir)
  const parts = hostUri.split(':');
  const host = parts.length > 1 ? parts.slice(0, -1).join(':') : parts[0];

  // 3. Sisa yang masih mengandung ':' = IPv6 -> skip
  if (!host || host.includes(':')) return null;

  // 4. Hostname biasa (localhost / nama domain)
  return host;
}

// Base URL API verse-web.
// Strategi: host dev server Expo mengikuti IP laptop saat ini secara dinamis,
// jadi ganti jaringan (WiFi / hotspot portabel) tanpa mengubah .env sama sekali.
export function getApiBaseUrl() {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const port = process.env.EXPO_PUBLIC_API_PORT || '3000';
    return `${window.location.protocol}//${window.location.hostname}:${port}`;
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.expoGoConfig?.debuggerHost ??
    '';

  const host = getHostFromHostUri(hostUri);

  if (host) {
    const port = process.env.EXPO_PUBLIC_API_PORT || '3000'; // port verse-web
    const url = `http://${host}:${port}`;
    if (__DEV__) console.log('[api] resolved base URL:', url);
    return url;
  }

  // Fallback: build production / tunnel tanpa IPv4 -> pakai konfigurasi eksplisit
  // URL3 = IP terbaru, URL2/URL = IP lama (backward compat)
  const fallback =
    process.env.EXPO_PUBLIC_API_URL3 ??
    process.env.EXPO_PUBLIC_API_URL2 ??
    process.env.EXPO_PUBLIC_API_URL;

  if (!fallback) {
    // Build produksi tanpa URL = aplikasi tidak bisa menghubungi server.
    if (!__DEV__) {
      console.error('[api] EXPO_PUBLIC_API_URL belum di-set saat build rilis; API tidak akan terjangkau.');
    }
    return 'http://localhost:3000';
  }

  // Rilis Android memblokir HTTP polos (cleartext), jadi produksi wajib HTTPS.
  if (!__DEV__ && !fallback.startsWith('https://')) {
    console.error('[api] URL produksi harus https://, sekarang:', fallback);
  }
  if (__DEV__) console.warn('[api] hostUri tidak mengandung IPv4:', hostUri, '-> fallback', fallback);
  return fallback;
}

// Wrapper fetch JSON seragam: timeout, error HTTP jadi Error dengan .status.
export async function fetchJson(url, options = {}, timeoutMs = 15000) {
  const { headers, signal: externalSignal, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener?.('abort', onExternalAbort);

  let response;
  try {
    response = await fetch(url, { ...rest, headers, signal: controller.signal });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Server tidak merespons. Periksa koneksi lalu coba lagi.');
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener?.('abort', onExternalAbort);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const err = new Error(errorData.error || errorData.message || `HTTP ${response.status}`);
    err.status = response.status;
    throw err;
  }
  if (response.status === 204) return null;
  return response.json();
}

// Pesan error API yang seragam di semua layar.
// status: kode HTTP (400, 401, 404, 500, ...); 0/undefined = gagal jaringan/timeout.
export function pesanErrorStatus(status, fallback = 'Permintaan gagal. Coba lagi.') {
  if (!status) return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.';
  if (status === 400) return 'Permintaan tidak valid.';
  if (status === 401) return 'Sesi berakhir. Silakan login ulang.';
  if (status === 403) return 'Akses ditolak.';
  if (status === 404) return 'Data tidak ditemukan.';
  if (status === 413) return 'Ukuran data terlalu besar.';
  if (status === 429) return 'Terlalu banyak permintaan. Coba lagi sebentar.';
  if (status >= 500) return 'Server sedang bermasalah. Coba lagi nanti.';
  return fallback;
}
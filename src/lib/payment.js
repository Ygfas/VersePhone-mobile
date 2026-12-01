import { AppState } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { getApiBaseUrl } from './api';

// Status yang dianggap final (tidak perlu dipantau lagi).
export const PAID_STATUSES = ['Process', 'Shipped', 'Delivered', 'Success'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Tambahkan penanda waktu supaya tidak pernah membaca cache lama.
function withCacheBuster(url) {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}_t=${Date.now()}`;
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Server mengembalikan respons yang tidak valid.');
  }
}

/**
 * Ambil status satu pesanan. Server selalu merekonsiliasi dengan Midtrans,
 * jadi nilai yang dikembalikan adalah status sebenarnya.
 */
export async function fetchPaymentStatus(orderId) {
  const url = withCacheBuster(
    `${getApiBaseUrl()}/api/payment?order_id=${encodeURIComponent(orderId)}`
  );

  const response = await fetch(url, {
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache',
    },
  });

  const data = await readJson(response);
  if (!response.ok) {
    throw new Error(data.error || `Server error (${response.status})`);
  }
  return data;
}

/**
 * Rekonsiliasi massal: dipakai saat Riwayat Pesanan dibuka atau aplikasi
 * kembali aktif. Ini yang memulihkan transaksi yang telanjur "Cancelled"
 * padahal sudah dibayar di Midtrans.
 */
export async function syncMyOrders({ idUser, orderIds } = {}) {
  const url = withCacheBuster(`${getApiBaseUrl()}/api/payment/sync`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    },
    body: JSON.stringify({
      id_user: idUser ?? null,
      order_ids: Array.isArray(orderIds) ? orderIds : [],
    }),
  });

  const data = await readJson(response);
  if (!response.ok) {
    throw new Error(data.error || `Server error (${response.status})`);
  }
  return data;
}

/**
 * Buka halaman pembayaran di Chrome (browser penuh, di luar aplikasi).
 * Kembali ke aplikasi tidak lagi bergantung pada tombol "kembali" di webview.
 */
export async function openInChrome(url) {
  if (!url) throw new Error('URL pembayaran tidak tersedia.');

  try {
    await Linking.openURL(url);
    return { mode: 'chrome' };
  } catch (linkingError) {
    console.warn('[payment] Gagal membuka browser eksternal, memakai in-app browser:', linkingError);
    const result = await WebBrowser.openBrowserAsync(url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
      toolbarColor: '#2196F3',
      showTitle: true,
    });
    return { mode: 'inapp', result };
  }
}

/**
 * Pantau status pembayaran sampai final.
 *
 * Polling hanya berjalan saat aplikasi aktif, jadi waktu selama pengguna
 * berada di Chrome tidak dihitung. Ini membuat alur pembayaran yang panjang
 * (mis. Kredivo) tetap terpantau tanpa membuat aplikasi menunggu sia-sia.
 */
export async function watchPayment(
  orderId,
  { maxPolls = 40, intervalMs = 4000, hardCapMs = 30 * 60 * 1000, onUpdate } = {}
) {
  const startedAt = Date.now();
  let polls = 0;
  let last = null;

  while (polls < maxPolls && Date.now() - startedAt < hardCapMs) {
    if (AppState.currentState === 'active') {
      polls += 1;
      try {
        const data = await fetchPaymentStatus(orderId);
        last = data;
        if (typeof onUpdate === 'function') onUpdate(data);

        if (PAID_STATUSES.includes(data.status) || data.status === 'Cancelled') {
          return data;
        }
      } catch (error) {
        console.log('[payment] polling status gagal:', error.message);
      }
      await sleep(intervalMs);
    } else {
      // Pengguna sedang di Chrome; tunggu sampai kembali ke aplikasi.
      await sleep(1000);
    }
  }

  return last;
}

/** URL halaman unggah bukti pembayaran (dibuka di Chrome). */
export function buildProofUploadUrl(orderId, userId) {
  const params = new URLSearchParams({ order_id: String(orderId) });
  if (userId) params.set('id_user', String(userId));
  return `${getApiBaseUrl()}/bukti-pembayaran?${params.toString()}`;
}

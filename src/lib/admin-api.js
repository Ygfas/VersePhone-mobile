import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getApiBaseUrl } from './api';
import { getAuthHeaders, clearAuth } from '../store/auth';

export class AdminApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

function mapNetworkError(err) {
  if (err?.name === 'AbortError') return err;
  const msg = String(err?.message || '');
  if (/Network request failed|Failed to fetch/i.test(msg)) {
    return new AdminApiError(
      'Tidak dapat terhubung ke server VersePhone. Pastikan backend Next.js berjalan dan perangkat berada di jaringan yang sama.',
      0
    );
  }
  return err instanceof AdminApiError ? err : new AdminApiError(msg || 'Permintaan gagal diproses.', 0);
}

export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (pathOrUrl.startsWith('http') || pathOrUrl.startsWith('data:')) return pathOrUrl;
  return `${getApiBaseUrl()}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export async function adminFetch(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 2 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await sendAdminRequest(path, options);
    } catch (err) {
      // Request GET pertama kadang gagal sesaat (koneksi baru / abort focus
      // ganda) lalu normal saat diulang. Ulang sekali sebelum menyerah.
      const transient = err instanceof AdminApiError && err.status === 0;
      const aborted = err?.name === 'AbortError';
      if (attempt + 1 >= maxAttempts || !transient || aborted) throw err;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
}

async function sendAdminRequest(path, options = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const baseHeaders = isFormData ? {} : { 'Content-Type': 'application/json' };
  const headers = getAuthHeaders({
    ...baseHeaders,
    ...(options.headers || {}),
  });

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const text = await res.text();
    let data = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: text };
      }
    }

    if (!res.ok) {
      // Hanya hapus sesi kalau token memang dikirim: 401 tanpa token terjadi
      // saat sesi belum selesai dipulihkan, bukan berarti tokennya tidak valid.
      if (res.status === 401 && headers.Authorization) {
        clearAuth();
      }
      throw new AdminApiError(
        data?.error || data?.message || `Server mengembalikan status ${res.status}.`,
        res.status
      );
    }

    return data;
  } catch (err) {
    throw mapNetworkError(err);
  }
}

export async function downloadAndShareReport(path, filename) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const headers = getAuthHeaders();

  if (Platform.OS === 'web') {
    const res = await fetch(url, { headers, credentials: 'include' });
    if (!res.ok) throw new AdminApiError('Gagal mengunduh file Excel.', res.status);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(blobUrl);
    return { shared: true, uri: filename };
  }

  try {
    const destination = new File(Paths.cache, filename);
    const downloaded = await File.downloadFileAsync(url, destination, {
      headers,
      idempotent: true,
    });

    if (!downloaded.exists) {
      throw new AdminApiError('File hasil unduhan tidak ditemukan di perangkat.', 0);
    }

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(downloaded.uri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Bagikan Laporan Excel',
        UTI: 'org.openxmlformats.spreadsheetml.sheet',
      });
    }
    return { shared: canShare, uri: downloaded.uri };
  } catch (err) {
    throw mapNetworkError(err);
  }
}

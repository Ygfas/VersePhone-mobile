import { getLanguage } from '../store/language-store';

// Format ikut bahasa aktif: id-ID (default) atau en-GB saat mode English.
// ponytail: dua locale saja; tambah locale baru di sini kalau perlu.
let cachedLang = null;
let cached = null;
function formatters() {
  const lang = getLanguage();
  if (cachedLang !== lang) {
    const locale = lang === 'en' ? 'en-GB' : 'id-ID';
    cachedLang = lang;
    cached = {
      idr: new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }),
      dateTime: new Intl.DateTimeFormat(locale, {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      dateOnly: new Intl.DateTimeFormat(locale, {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    };
  }
  return cached;
}

export function toIdr(hargaJuta) {
  const n = Number(hargaJuta);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 1_000_000);
}

export function formatIdr(amountIdr) {
  const n = Number(amountIdr);
  if (!Number.isFinite(n)) return 'Rp 0';
  return formatters().idr.format(Math.round(n));
}

export function formatCompactIdr(amountIdr) {
  const n = Number(amountIdr) || 0;
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1)}jt`;
  if (abs >= 1_000) return `Rp ${Math.round(n / 1_000)}rb`;
  return formatIdr(n);
}

export function formatDateTimeId(value) {
  if (!value || value === '-') return '-';
  try {
    const raw = String(value).trim();
    const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}+07:00`;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return raw;
    return formatters().dateTime.format(d);
  } catch {
    return String(value);
  }
}

export function formatDateShortId(value) {
  if (!value || value === '-') return '-';
  try {
    const raw = String(value).trim();
    const iso = raw.includes('T') ? raw : raw.length === 10 ? `${raw}T00:00:00+07:00` : `${raw.replace(' ', 'T')}+07:00`;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return raw;
    return formatters().dateOnly.format(d);
  } catch {
    return String(value);
  }
}

export function estimateReadingStats(text) {
  const clean = String(text || '').trim();
  if (!clean) return { words: 0, minutes: 0 };
  const words = clean.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return { words, minutes };
}

export const STATUS_OPTIONS = [
  { key: 'Pending', label: 'Pending' },
  { key: 'Process', label: 'Diproses' },
  { key: 'Shipped', label: 'Dikirim' },
  { key: 'Delivered', label: 'Diterima' },
  { key: 'Success', label: 'Sukses' },
  { key: 'Cancelled', label: 'Dibatalkan' },
];

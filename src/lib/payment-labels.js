// Label metode pembayaran yang dipakai bareng di riwayat, notifikasi, dan
// dashboard admin. Nilai mentahnya: id metode di checkout (api/payment).
const LABELS = {
  all: 'Midtrans Gateway',
  qris: 'QRIS / E-Wallet',
  gopay: 'GoPay',
  bca: 'Transfer BCA',
  mandiri: 'Transfer Mandiri',
  bri: 'Transfer BRI',
  credit_card: 'Kartu Kredit/Debit',
  kredivo: 'Kredivo (Pay Later)',
  akulaku: 'Akulaku PayLater',
  cod: 'COD (Bayar di Tempat)',
  manual: 'Input Admin',
};

// COD & e-wallet dibatasi Rp 5 juta (limit pemilik toko), sama dengan
// penjagaan di server (/api/payment).
export const PAYMENT_LIMIT_IDR = 5_000_000;
export const LIMITED_METHODS = ['cod', 'qris', 'gopay'];

// Versi pendek untuk chip/badge di daftar yang sempit.
const SHORT = {
  all: 'Midtrans',
  qris: 'QRIS',
  gopay: 'GoPay',
  bca: 'BCA',
  mandiri: 'Mandiri',
  bri: 'BRI',
  credit_card: 'Kartu',
  kredivo: 'Kredivo',
  akulaku: 'Akulaku',
  cod: 'COD',
  manual: 'Manual',
};

export function paymentLabel(metode) {
  const key = String(metode || '').toLowerCase();
  return LABELS[key] || 'Tidak tercatat';
}

export function paymentShortLabel(metode) {
  const key = String(metode || '').toLowerCase();
  return SHORT[key] || paymentLabel(metode);
}

export function isCod(metode) {
  return String(metode || '').toLowerCase() === 'cod';
}

export function isLimitedMethod(metode) {
  return LIMITED_METHODS.includes(String(metode || '').toLowerCase());
}

// Total bayar di checkout: subtotal + ongkir + biaya admin - diskon, tidak
// pernah negatif. Dipisah ke sini supaya bisa diuji tanpa device.
export function hitungTotalBayar({ subtotal = 0, ongkir = 0, adminFee = 0, diskon = 0 }) {
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return Math.max(0, n(subtotal) + n(ongkir) + n(adminFee) - n(diskon));
}

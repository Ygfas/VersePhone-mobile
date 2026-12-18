// Self-check logika murni tanpa framework (assert). Jalankan: npm test
import assert from 'node:assert/strict';
import { buatDeskripsiProduk } from '../src/lib/deskripsi-produk.js';
import {
  paymentLabel,
  paymentShortLabel,
  isCod,
  isLimitedMethod,
  hitungTotalBayar,
  PAYMENT_LIMIT_IDR,
} from '../src/lib/payment-labels.js';
import { slugify, hargaKeRupiah, resolveProductImage } from '../src/lib/product-map.js';

// --- payment-labels ---
assert.equal(paymentLabel('cod'), 'COD (Bayar di Tempat)');
assert.equal(paymentLabel('qris'), 'QRIS / E-Wallet');
assert.equal(paymentLabel('ngawur'), 'Tidak tercatat');
assert.equal(paymentShortLabel('credit_card'), 'Kartu');
assert.equal(isCod('COD'), true);
assert.equal(isCod('bca'), false);
assert.equal(isLimitedMethod('gopay'), true);
assert.equal(isLimitedMethod('bca'), false);
assert.equal(PAYMENT_LIMIT_IDR, 5_000_000);

// --- hitungTotalBayar (uang: subtotal + ongkir + admin - diskon, tidak negatif) ---
assert.equal(hitungTotalBayar({ subtotal: 10_000_000, ongkir: 20_000, adminFee: 1000, diskon: 0 }), 10_021_000);
assert.equal(hitungTotalBayar({ subtotal: 10_000_000, ongkir: 20_000, adminFee: 1000, diskon: 250_000 }), 9_771_000);
assert.equal(hitungTotalBayar({ subtotal: 50_000, ongkir: 0, adminFee: 0, diskon: 999_999 }), 0);
assert.equal(hitungTotalBayar({ subtotal: '100000', ongkir: '20000' }), 120_000, 'string angka tetap dihitung');
assert.equal(hitungTotalBayar({ subtotal: 100_000, ongkir: undefined, diskon: 'abc' }), 100_000, 'nilai ngawur dianggap 0');

// --- product-map (pemetaan produk dari API) ---
assert.equal(slugify('Samsung Galaxy S26 Ultra'), 'samsung-galaxy-s26-ultra');
assert.equal(slugify('  Vivo X500 Pro+ 5G  '), 'vivo-x500-pro-5g');
assert.equal(slugify('+++'), '');
assert.equal(slugify(null), '');
assert.equal(hargaKeRupiah('31.08'), 31_080_000);
assert.equal(hargaKeRupiah('0.5'), 500_000);
assert.equal(hargaKeRupiah(null), 0);
assert.equal(hargaKeRupiah('abc'), 0);
const BASE = 'http://localhost:3000';
assert.equal(resolveProductImage('https://cdn.example.com/a.jpg', BASE), 'https://cdn.example.com/a.jpg');
assert.equal(resolveProductImage('/api/product/image/3', BASE), `${BASE}/api/product/image/3`);
assert.match(resolveProductImage('/api/product/image/3', BASE, { cacheBust: true }), /^http:\/\/localhost:3000\/api\/product\/image\/3\?v=\d+$/);
assert.equal(resolveProductImage('QUJD', BASE), 'data:image/jpeg;base64,QUJD');
assert.equal(resolveProductImage(null, BASE, { fallbackId: 9 }), `${BASE}/api/product/image/9`);
assert.equal(resolveProductImage('', BASE), null);

// --- deskripsi-produk ---
assert.equal(buatDeskripsiProduk(null), '');
const p = {
  brand: 'Samsung',
  title: 'Samsung Galaxy S26 Ultra',
  colors: ['Black', 'White'],
  specs: {
    'Processor (SoC)': 'Snapdragon 8 Elite',
    RAM: '16',
    'Internal Storage (ROM)': '1 TB',
    'Kamera Belakang': '200 MP',
    'Kamera Depan': '12 MP',
    'Kapasitas Baterai': '5000 mAh',
    'Daya Charging': '-',
    'Sistem Operasi': 'Android 16',
    Jaringan: '5G',
  },
};
const teks = buatDeskripsiProduk(p);
assert.ok(teks.length > 400, 'deskripsi harus panjang');
assert.ok(teks.split('\n\n').length >= 4, 'deskripsi harus beberapa paragraf');
assert.ok(!teks.includes('Samsung Samsung'), 'brand tidak boleh dobel');
assert.ok(!teks.includes('undefined'), 'tidak boleh ada undefined');
assert.ok(teks.includes('Snapdragon 8 Elite'), 'spesifikasi asli dipakai');
assert.ok(!teks.includes('Daya Charging'), 'nilai "-" dilewati');
assert.ok(teks.includes('garansi resmi'), 'kalimat penutup garansi ada');

// Produk tanpa spesifikasi tetap punya teks (tidak kosong).
const minimal = buatDeskripsiProduk({ brand: 'Xiaomi', title: 'Xiaomi 17 Ultra' });
assert.ok(minimal.length > 100);
assert.ok(minimal.startsWith('Xiaomi 17 Ultra'));

console.log('OK — check-logic: payment-labels + deskripsi-produk lulus');

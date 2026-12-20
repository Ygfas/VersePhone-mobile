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
import { slugify, hargaKeRupiah, resolveProductImage, petakanProdukApi, petakanBrandApi } from '../src/lib/product-map.js';
import { validateProductForm } from '../src/lib/product-form.js';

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

// --- petakanProdukApi / petakanBrandApi ---
{
  const api = [
    { id_produk: 1, nama: 'Samsung', jenis: 'Galaxy S26', harga: '31.08', stok: 5, gambar: '/api/product/image/1', rating_average: '4.5', review_count: 2, kategori: 'Aksesoris', kategori_slug: 'aksesoris' },
    { id_produk: 2, nama: 'Apple', jenis: null, harga: '0', stok: null },
  ];
  const mapped = petakanProdukApi(api, BASE);
  assert.equal(mapped.length, 2);
  assert.deepEqual(
    { id: mapped[0].id, brand: mapped[0].brand, name: mapped[0].name, price: mapped[0].price, slug: mapped[0].slug, rating: mapped[0].rating, reviewCount: mapped[0].reviewCount },
    { id: 1, brand: 'Samsung', name: 'Galaxy S26', price: 31_080_000, slug: 'galaxy-s26', rating: 4.5, reviewCount: 2 }
  );
  assert.match(mapped[0].image, /\/api\/product\/image\/1/);
  assert.equal(mapped[0].category, 'Aksesoris');
  assert.equal(mapped[0].categorySlug, 'aksesoris');
  assert.equal(mapped[1].category, '');
  assert.equal(mapped[1].name, 'Apple');
  assert.equal(mapped[1].stock, 0);
  assert.deepEqual(petakanProdukApi(null, BASE), []);

  const brands = petakanBrandApi(
    [{ id: 'apple', nama: 'Apple', logo: '/api/brand/image/1' }, { nama: '' }, null],
    BASE
  );
  assert.equal(brands.length, 1);
  assert.equal(brands[0].logo, `${BASE}/api/brand/image/1`);
  assert.deepEqual(petakanBrandApi(undefined, BASE), []);
}

// --- validateProductForm (admin) ---
{
  const ok = validateProductForm({ nama: 'Samsung', jenis: 'Galaxy S26', harga: '12.5', stok: '10', id_kategori: 1 });
  assert.deepEqual(ok.errors, {});
  assert.equal(ok.hargaNum, 12.5);
  assert.equal(ok.stokNum, 10);

  const bad = validateProductForm({ nama: 'A', jenis: '', harga: '0', stok: '-1' });
  assert.ok(bad.errors.nama && bad.errors.jenis && bad.errors.harga && bad.errors.stok && bad.errors.id_kategori);
  const koma = validateProductForm({ nama: 'Xiaomi', jenis: '15', harga: '12,5', stok: '0', id_kategori: 1 });
  assert.deepEqual(koma.errors, {});
  assert.equal(koma.hargaNum, 12.5);
  const tanpaKategori = validateProductForm({ nama: 'Samsung', jenis: 'Galaxy S26', harga: '12.5', stok: '10' });
  assert.ok(tanpaKategori.errors.id_kategori);

  const varianOk = validateProductForm({
    nama: 'Samsung', jenis: 'Galaxy S26', harga: '12.5', stok: '10', id_kategori: 1,
    variants: [
      { RAM: '8', ROM: '256 GB', harga: '12.5', stok: '10' },
      { RAM: '12', ROM: '512 GB', harga: '15', stok: '5' },
    ],
  });
  assert.deepEqual(varianOk.errors, {});
  const varianBad = validateProductForm({
    nama: 'Samsung', jenis: 'Galaxy S26', harga: '12.5', stok: '10', id_kategori: 1,
    variants: [
      { RAM: '8', ROM: '256 GB', harga: '12.5', stok: '10' },
      { RAM: '8', ROM: '256 GB', harga: '0', stok: '-1' },
      { RAM: '9', ROM: '', harga: 'x', stok: 'x' },
    ],
  });
  assert.ok(varianBad.errors['varian_1_ROM'] && varianBad.errors['varian_1_harga'] && varianBad.errors['varian_1_stok']);
  assert.ok(varianBad.errors['varian_2_RAM'] && varianBad.errors['varian_2_ROM']);
}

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

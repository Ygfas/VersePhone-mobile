// Cek cepat logika FAQ tanpa device:
//   node scripts/check-faq.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { findIn, searchIn } from '../src/lib/faq-match.js';

const FAQS = JSON.parse(fs.readFileSync(new URL('../src/lib/faq.json', import.meta.url), 'utf8'));

assert.ok(FAQS.length >= 20, 'minimal 20 pertanyaan');
for (const f of FAQS) {
  assert.ok(f.id && f.kategori && f.q && f.a, `entri tidak lengkap: ${f.id}`);
  assert.ok(Array.isArray(f.keywords) && f.keywords.length > 0, `keywords kosong: ${f.id}`);
}
assert.equal(new Set(FAQS.map((f) => f.id)).size, FAQS.length, 'id harus unik');

const must = [
  ['metode pembayaran apa aja?', 'bayar-01'],
  ['lacak pesanan saya', 'pesan-02'],
  ['paket saya belum sampai', 'kirim-04'],
  ['kapan batas waktu bayar', 'bayar-02'],
  ['cara klaim garansi hp rusak', 'garansi-01'],
  ['lupa password', 'akun-02'],
  ['bisa cod?', 'bayar-03'],
  ['berapa lama pengiriman', 'kirim-01'],
  ['cara pesan hp', 'pesan-01'],
  ['tukar unit rusak', 'garansi-03'],
];
for (const [q, id] of must) {
  const r = findIn(FAQS, q);
  assert.ok(r, `harus terjawab lokal: "${q}"`);
  assert.equal(r.entry.id, id, `"${q}" harus ke ${id}, dapat ${r.entry.id}`);
}

// Pertanyaan di luar knowledge base wajib dilempar ke AI, bukan dijawab ngawur.
for (const q of ['apa itu verse', 'mau tanya soal kamera hp', 'harga saham hari ini']) {
  assert.equal(findIn(FAQS, q), null, `"${q}" tidak boleh dijawab lokal`);
}

assert.ok(searchIn(FAQS, 'pembayaran').length > 0, 'pencarian Pusat Bantuan harus ada hasil');
assert.equal(searchIn(FAQS, '').length, FAQS.length, 'pencarian kosong mengembalikan semua');

console.log(`OK — ${FAQS.length} FAQ, ${new Set(FAQS.map((f) => f.kategori)).size} kategori`);

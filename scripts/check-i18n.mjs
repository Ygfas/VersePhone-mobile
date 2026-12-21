// Cek cakupan terjemahan layar USER tanpa device:
//   node scripts/check-i18n.mjs
// Gagal kalau ada teks UI berbahasa Indonesia di layar user yang belum punya
// padanan di kamus EN (src/store/language-store.js) — teks itu akan jatuh ke
// MyMemory yang lambat/terbatas, jadi dianggap gap.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';

const traverse = traverseModule.default || traverseModule;
const root = path.resolve(import.meta.dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// 1) FAQ statis harus punya versi Inggris lengkap.
const FAQS = JSON.parse(read('src/lib/faq.json'));
const FAQ_EN = JSON.parse(read('src/lib/faq-en.json'));
for (const f of FAQS) {
  const en = FAQ_EN[f.id];
  assert.ok(en && en.q && en.a, `FAQ tanpa terjemahan EN: ${f.id}`);
}
assert.equal(Object.keys(FAQ_EN).length, FAQS.length, 'jumlah FAQ EN harus sama dengan FAQ asli');

// 2) Kamus EN.
const dict = new Set();
const KEY_RE = /^\s*'((?:[^'\\]|\\.)*)'\s*:/gm;
let m;
while ((m = KEY_RE.exec(read('src/store/language-store.js')))) dict.add(m[1]);
assert.ok(dict.size > 600, `kamus terlalu kecil: ${dict.size}`);

// 3) Literal Indonesia di layar user (admin tidak ikut diterjemahkan).
const ID_WORDS = /\b(yang|untuk|tidak|belum|sudah|dengan|dari|atau|anda|kamu|pesanan|produk|alamat|pembayaran|harga|sedang|dalam|juga|hanya|masih|cara|hapus|simpan|cari|lihat|tambah|ubah|pilih|masuk|keluar|ulasan|keranjang|voucher|diskon|ongkir|garansi|toko|ponsel|akun|profil|waktu|tanggal|status|bantuan|kirim|terima|bayar|barang|jumlah|nama|nomor|telepon|kode|riwayat|aplikasi|bahasa|lokasi|peta|kembali|lanjut|selesai|gagal|berhasil|belanja|pengiriman|kecamatan|kelurahan|kota|provinsi|jalan|catatan|menit|minggu|bulan|tahun|bagaimana|mengapa|silakan|maaf|selamat|datang|batas|maksimal|wajib|gratis|segel)\b/i;
const SKIP = [
  /^[[/]/,
  /^\.{1,2}\//, // path import relatif
  /^</,
  /DOCTYPE/,
  /^(https?:|mailto:|Bearer|data:image)/,
  /^Kamu adalah "Verse CS"/,
  /^VersePhone: toko HP/,
  /^Mode development/,
  /^Syarat & Ketentuan Versephone/,
  /^Kebijakan Privasi Versephone/,
  /^VersePhone (Terms|Privacy)/,
];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', 'admin', '__tests__'].includes(e.name)) continue;
      walk(p, out);
    } else if (/\.(jsx?|tsx?)$/.test(e.name) && !/\.test\./.test(e.name)) out.push(p);
  }
  return out;
}

const gaps = [];
for (const file of walk(path.join(root, 'src')).filter((f) => !f.includes(`${path.sep}(admin)`))) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  // Kamus itu sendiri + util admin/stopword bukan teks layar.
  if (['src/store/language-store.js', 'src/lib/faq-match.js', 'src/lib/admin-api.js', 'src/lib/ai-translate.js', 'src/lib/deskripsi-produk.js', 'src/app/pilih-lokasi-peta.jsx'].includes(rel)) continue;
  const ast = parse(fs.readFileSync(file, 'utf8'), { sourceType: 'module', plugins: ['jsx', 'typescript'] });
  const consider = (raw) => {
    const key = String(raw).replace(/\s+/g, ' ').trim();
    if (key.length < 4 || !ID_WORDS.test(key)) return;
    if (SKIP.some((re) => re.test(key))) return;
    if (/^[a-z0-9@._&?=-]+$/.test(key)) return; // route id, email, query string
    if (dict.has(key)) return;
    gaps.push(`${rel}: ${key.slice(0, 70)}`);
  };
  traverse(ast, {
    JSXText(p) { consider(p.node.value); },
    StringLiteral(p) { consider(p.node.value); },
    TemplateLiteral(p) { p.node.quasis.forEach((q) => consider(q.value.cooked)); },
  });
}

const unique = [...new Set(gaps)];
assert.equal(unique.length, 0, `teks UI belum diterjemahkan:\n  ${unique.join('\n  ')}`);
console.log(`OK — ${dict.size} entri kamus, ${FAQS.length} FAQ punya versi EN`);

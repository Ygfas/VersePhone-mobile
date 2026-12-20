// Validasi form produk admin (dipisah supaya bisa dites tanpa RN).
export function validateProductForm(form = {}) {
  const errors = {};
  if (String(form.nama || '').trim().length < 2) {
    errors.nama = 'Nama brand minimal 2 karakter.';
  }
  if (String(form.jenis || '').trim().length < 2) {
    errors.jenis = 'Model / tipe produk minimal 2 karakter.';
  }
  const hargaNum = Number(String(form.harga ?? '').replace(',', '.'));
  if (!Number.isFinite(hargaNum) || hargaNum <= 0) {
    errors.harga = 'Masukkan harga valid dalam juta (mis. 12.5 untuk Rp 12.500.000).';
  }
  const stokNum = parseInt(form.stok, 10);
  if (!Number.isInteger(stokNum) || stokNum < 0) {
    errors.stok = 'Stok harus bilangan bulat 0 atau lebih.';
  }
  const idKategori = Number(form.id_kategori);
  if (!Number.isInteger(idKategori) || idKategori <= 0) {
    errors.id_kategori = 'Pilih kategori produk.';
  }
  return { errors, hargaNum, stokNum };
}

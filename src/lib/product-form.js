// Validasi form produk admin (dipisah supaya bisa dites tanpa RN).
const RAM_VALID = new Set(['3', '4', '6', '8', '12', '16', '32']);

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
  if (Array.isArray(form.variants)) {
    if (form.variants.length === 0) {
      errors.varian = 'Tambahkan minimal satu varian.';
    }
    const seen = new Set();
    form.variants.forEach((v, i) => {
      const ram = String(v?.RAM ?? '').trim();
      const rom = String(v?.ROM ?? '').trim();
      const harga = Number(String(v?.harga ?? '').replace(',', '.'));
      const stok = parseInt(String(v?.stok ?? ''), 10);
      if (!RAM_VALID.has(ram)) {
        errors[`varian_${i}_RAM`] = 'RAM varian tidak valid.';
      }
      if (!rom || rom.length > 11) {
        errors[`varian_${i}_ROM`] = 'ROM varian wajib diisi.';
      }
      if (!Number.isFinite(harga) || harga <= 0) {
        errors[`varian_${i}_harga`] = 'Harga varian harus lebih dari 0.';
      }
      if (!Number.isInteger(stok) || stok < 0) {
        errors[`varian_${i}_stok`] = 'Stok varian harus bilangan bulat 0 atau lebih.';
      }
      const key = `${ram}|${rom}`;
      if (seen.has(key)) {
        errors[`varian_${i}_ROM`] = 'Varian RAM/ROM duplikat.';
      }
      seen.add(key);
    });
  }
  return { errors, hargaNum, stokNum };
}

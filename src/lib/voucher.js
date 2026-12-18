import { tr } from '../store/language-store';
import { formatIdr, formatDateShortId } from './format';

// Helper tampilan voucher — dipakai strip beranda dan layar /voucher supaya
// teksnya konsisten dan tidak ada logika label yang ditulis dua kali.

// Jenis voucher: badge kecil di kartu.
export function voucherJenis(v) {
  if (v.tipe === 'ongkir') return tr('Gratis Ongkir');
  if (v.tipe === 'persen') return tr('Diskon');
  return tr('Potongan');
}

// Nilai utama yang ditonjolkan di kartu.
export function voucherNominal(v) {
  if (v.tipe === 'persen') return `${v.nilai}%`;
  if (v.tipe === 'ongkir') return tr('Gratis');
  return formatIdr(v.nilai);
}

// Syarat lengkap (layar /voucher) sebagai potongan terjemahan.
export function voucherSyarat(v) {
  const bagian = [];
  if (Number(v.min_belanja) > 0) bagian.push(`${tr('Min. belanja')} ${formatIdr(v.min_belanja)}`);
  if (v.maks_diskon) bagian.push(`${tr('Maks. potongan')} ${formatIdr(v.maks_diskon)}`);
  if (v.reset_harian) bagian.push(tr('Sekali per hari'));
  if (v.sisa_kuota != null) bagian.push(`${tr('Sisa')} ${v.sisa_kuota} ${tr('pemakaian')}`);
  if (v.berakhir) bagian.push(`${tr('Berlaku s/d')} ${formatDateShortId(v.berakhir)}`);
  return bagian;
}

// Ringkasan syarat untuk kartu kecil di beranda (maks 2 baris).
export function voucherSyaratRingkas(v) {
  const min = Number(v.min_belanja) > 0
    ? `${tr('Min. belanja')} ${formatIdr(v.min_belanja)}`
    : tr('Tanpa minimum belanja');
  if (v.berakhir) return `${min} · ${tr('Berlaku s/d')} ${formatDateShortId(v.berakhir)}`;
  return min;
}

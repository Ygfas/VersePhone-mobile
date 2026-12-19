import { voucherJenis, voucherNominal, voucherSyarat, voucherSyaratRingkas } from '../voucher';

test('voucherJenis memetakan tipe ke label', () => {
  expect(voucherJenis({ tipe: 'ongkir' })).toBe('Gratis Ongkir');
  expect(voucherJenis({ tipe: 'persen' })).toBe('Diskon');
  expect(voucherJenis({ tipe: 'nominal' })).toBe('Potongan');
  expect(voucherJenis({ tipe: 'lain' })).toBe('Potongan');
});

test('voucherNominal menghitung persen/ongkir/nominal', () => {
  expect(voucherNominal({ tipe: 'persen', nilai: 25 })).toBe('25%');
  expect(voucherNominal({ tipe: 'ongkir' })).toBe('Gratis');
  expect(voucherNominal({ tipe: 'nominal', nilai: 50_000 })).toMatch(/50\.000/);
});

test('voucherSyarat menyusun syarat yang ada saja', () => {
  const bagian = voucherSyarat({
    min_belanja: 100_000,
    maks_diskon: 20_000,
    reset_harian: 1,
    sisa_kuota: 3,
    berakhir: '2026-12-31',
  });
  expect(bagian.length).toBe(5);
  expect(bagian[0]).toMatch(/100\.000/);
  expect(voucherSyarat({})).toEqual([]);
});

test('voucherSyaratRingkas tanpa minimum', () => {
  expect(voucherSyaratRingkas({ min_belanja: 0 })).toBe('Tanpa minimum belanja');
  expect(voucherSyaratRingkas({ min_belanja: 50_000 })).toMatch(/50\.000/);
});

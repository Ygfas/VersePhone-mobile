import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import VoucherCard from '../VoucherCard';

const onPress = jest.fn();

const renderVoucher = (voucher) =>
  render(<VoucherCard voucher={voucher} isDark={false} onPress={onPress} />);

test('voucher ongkir menampilkan jenis dan nominal tanpa teks dobel', async () => {
  await renderVoucher({ kode: 'ONGKIR0', tipe: 'ongkir', nilai: 0, min_belanja: 0 });
  expect(screen.getByText('Gratis Ongkir')).toBeTruthy();
  expect(screen.getByText('Gratis')).toBeTruthy();
  expect(screen.getByText('ONGKIR0')).toBeTruthy();
  expect(screen.getByText('Tanpa minimum belanja')).toBeTruthy();
});

test('voucher persen menampilkan 25% dan minimum belanja terformat', async () => {
  await renderVoucher({ kode: 'HEMAT25', tipe: 'persen', nilai: 25, min_belanja: 100_000 });
  expect(screen.getByText('Diskon')).toBeTruthy();
  expect(screen.getByText('25%')).toBeTruthy();
  expect(screen.getByText('Min. belanja Rp 100.000')).toBeTruthy();
});

test('voucher nominal menampilkan Rp dan label harian bila reset_harian', async () => {
  await renderVoucher({ kode: 'POTONG50', tipe: 'nominal', nilai: 50_000, min_belanja: 0, reset_harian: 1 });
  expect(screen.getByText('Potongan')).toBeTruthy();
  expect(screen.getByText('Rp 50.000')).toBeTruthy();
  expect(screen.getByText('Harian')).toBeTruthy();
});

test('menekan kartu memanggil onPress', async () => {
  onPress.mockClear();
  const user = userEvent.setup();
  await renderVoucher({ kode: 'KLIK', tipe: 'persen', nilai: 10, min_belanja: 0 });
  await user.press(screen.getByLabelText('Diskon KLIK'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

import React from 'react';
import { render, screen } from '@testing-library/react-native';
import PesanError from '../PesanError';
import Skeleton from '../Skeleton';

test('PesanError menampilkan pesan error', async () => {
  await render(<PesanError pesan="Gagal memuat produk" />);
  expect(screen.getByText('Gagal memuat produk')).toBeTruthy();
});

test('Skeleton bisa dirender dengan className tambahan', async () => {
  await render(<Skeleton className="h-4 w-10" />);
  expect(screen.toJSON()).toBeTruthy();
});

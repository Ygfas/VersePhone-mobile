import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import ProductCard from '../ProductCard';

const product = {
  id: 7,
  brand: 'Samsung',
  name: 'Galaxy S26 Ultra',
  price: 10_000_000,
  image: 'http://localhost:3000/api/product/image/7',
  rating: 4.5,
  reviewCount: 2,
  stock: 5,
};

const renderCard = (props = {}) =>
  render(
    <ProductCard
      product={product}
      isDarkMode={false}
      isWish={false}
      onOpen={() => {}}
      onToggleWish={() => {}}
      {...props}
    />
  );

test('menampilkan brand, nama, harga, rating, dan stok', async () => {
  await renderCard();
  expect(screen.getByText('Samsung')).toBeTruthy();
  expect(screen.getByText('Galaxy S26 Ultra')).toBeTruthy();
  expect(screen.getByText('Rp 10.000.000')).toBeTruthy();
  expect(screen.getByText('4.5 (2)')).toBeTruthy();
  expect(screen.getByText(/unit/)).toBeTruthy();
});

test('produk tanpa ulasan menampilkan "Belum ada ulasan"', async () => {
  await renderCard({ product: { ...product, rating: 0, reviewCount: 0 } });
  expect(screen.getByText('Belum ada ulasan')).toBeTruthy();
});

test('tap kartu memanggil onOpen, tombol hati memanggil onToggleWish', async () => {
  const onOpen = jest.fn();
  const onToggleWish = jest.fn();
  const user = userEvent.setup();
  await renderCard({ onOpen, onToggleWish });

  await user.press(screen.getByText('Galaxy S26 Ultra'));
  expect(onOpen).toHaveBeenCalledTimes(1);

  await user.press(screen.getByLabelText('Tambah ke wishlist'));
  expect(onToggleWish).toHaveBeenCalledTimes(1);
});

test('label tombol hati berubah saat sudah di wishlist', async () => {
  await renderCard({ isWish: true });
  expect(screen.getByLabelText('Hapus dari wishlist')).toBeTruthy();
});

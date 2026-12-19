import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import ProductReviews from '../ProductReviews';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: false })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true })),
}));

beforeEach(() => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      summary: { count: 2, average: 4.5, distribution: { 5: 1, 4: 1 } },
      reviews: [
        { id_review: 1, rating: 5, komentar: 'Mantap', username: 'budi', created_at: '2026-12-01T10:00:00.000Z' },
      ],
      mine: null,
    }),
  }));
});

afterEach(() => {
  jest.clearAllMocks();
});

test('ProductReviews memuat ringkasan rating dan ulasan dari API', async () => {
  await render(<ProductReviews productId={1} />);
  expect(global.fetch).toHaveBeenCalledWith(
    expect.stringContaining('/api/reviews/product?id=1'),
    expect.any(Object)
  );
  await waitFor(() => expect(screen.getByText('4.5')).toBeTruthy());
  expect(screen.getByText('2 ulasan pembeli')).toBeTruthy();
  expect(screen.getByText('Mantap')).toBeTruthy();
});

test('ProductReviews menampilkan state kosong saat belum ada ulasan', async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      summary: { count: 0, average: 0, distribution: {} },
      reviews: [],
      mine: null,
    }),
  }));
  await render(<ProductReviews productId={1} />);
  await waitFor(() => expect(screen.getAllByText('Belum ada ulasan').length).toBeGreaterThan(0));
  expect(screen.getByText('Tulis Ulasan')).toBeTruthy();
});

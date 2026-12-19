import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import ErrorBoundary from '../ErrorBoundary';
import Text from '../Text.jsx';

function Boom() {
  throw new Error('boom');
}

test('ErrorBoundary menampilkan fallback saat child crash', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await render(
    <ErrorBoundary>
      <Boom />
    </ErrorBoundary>
  );
  expect(screen.getByText('Terjadi Kesalahan')).toBeTruthy();
  expect(screen.getByLabelText('Coba lagi')).toBeTruthy();
  spy.mockRestore();
});

test('ErrorBoundary merender children saat normal', async () => {
  await render(
    <ErrorBoundary>
      <Text>Konten aman</Text>
    </ErrorBoundary>
  );
  expect(screen.getByText('Konten aman')).toBeTruthy();
});

test('tombol Coba Lagi bisa ditekan', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  const user = userEvent.setup();
  await render(
    <ErrorBoundary>
      <Boom />
    </ErrorBoundary>
  );
  await user.press(screen.getByLabelText('Coba lagi'));
  expect(screen.getByText('Terjadi Kesalahan')).toBeTruthy();
  spy.mockRestore();
});

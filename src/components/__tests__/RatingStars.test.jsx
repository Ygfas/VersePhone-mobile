import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import RatingStars from '../RatingStars';

test('RatingStars read-only merender bintang tanpa tombol', async () => {
  await render(<RatingStars value={4.5} />);
  expect(screen.toJSON()).toBeTruthy();
  expect(screen.queryByLabelText('Beri 1 bintang')).toBeNull();
});

test('RatingStars editable memanggil onChange dengan nilai bintang', async () => {
  const onChange = jest.fn();
  const user = userEvent.setup();
  await render(<RatingStars value={0} editable onChange={onChange} />);
  await user.press(screen.getByLabelText('Beri 3 bintang'));
  expect(onChange).toHaveBeenCalledWith(3);
});

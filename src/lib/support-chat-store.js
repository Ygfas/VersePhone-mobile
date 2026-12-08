import { useSyncExternalStore } from 'react';

// Store kecil supaya tombol "Tanya CS" di mana pun bisa membuka widget chat
// yang dipasang di root layout (satu instance untuk semua halaman).
let state = { open: false, preset: null, seq: 0 };
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const openSupportChat = (preset = null) => {
  if (state.open && preset === null) return;
  state = { open: true, preset, seq: state.seq + 1 };
  emit();
};

export const closeSupportChat = () => {
  if (!state.open) return;
  state = { ...state, open: false };
  emit();
};

export const useSupportChat = () =>
  useSyncExternalStore(subscribe, () => state, () => state);

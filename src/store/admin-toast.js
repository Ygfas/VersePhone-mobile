import { useSyncExternalStore } from 'react';

let currentToast = null;
let dismissTimer = null;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return currentToast;
}

export function hideAdminToast() {
  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimer = null;
  }
  currentToast = null;
  emit();
}

export function showAdminToast({ type = 'info', title, message, onPress = null }) {
  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimer = null;
  }
  currentToast = {
    id: Date.now(),
    type,
    title: title || (type === 'success' ? 'Berhasil' : type === 'error' ? 'Gagal' : 'Info'),
    message: message || '',
    onPress,
  };
  emit();
  dismissTimer = setTimeout(() => {
    hideAdminToast();
  }, 4000);
}

export function useAdminToast() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

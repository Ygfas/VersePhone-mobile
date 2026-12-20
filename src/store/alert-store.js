import { useSyncExternalStore } from 'react';

let alertConfig = null;
const listeners = new Set();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  return alertConfig;
}

export const Alert = {
  alert: (title, message, buttons = [{ text: 'OK' }]) => {
    alertConfig = { title, message, buttons };
    emit();
  },
  hide: () => {
    alertConfig = null;
    emit();
  }
};

export function useAlert() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

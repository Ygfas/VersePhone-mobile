import { useCallback, useSyncExternalStore } from 'react';

let alertConfig = null;
const listeners = new Set();

const broadcast = (cfg) => {
  alertConfig = cfg;
  listeners.forEach((fn) => fn());
};

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const getSnapshot = () => alertConfig;

export function useVerseAlert() {
  const config = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const alert = useCallback((title, message, buttons = [{ text: 'OK' }]) => {
    broadcast({ title, message, buttons });
  }, []);

  const hide = useCallback(() => broadcast(null), []);

  return { alertConfig: config, alert, hide };
}

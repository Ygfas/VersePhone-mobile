import { useState, useCallback, useEffect } from 'react';

let alertConfig = null;
const listeners = new Set();

const broadcast = (cfg) => {
  alertConfig = cfg;
  listeners.forEach((fn) => fn(cfg));
};

export function useVerseAlert() {
  const [config, setConfig] = useState(alertConfig);

  const alert = useCallback((title, message, buttons = [{ text: 'OK' }]) => {
    broadcast({ title, message, buttons });
  }, []);

  const hide = useCallback(() => broadcast(null), []);

  useEffect(() => {
    listeners.add(setConfig);
    setConfig(alertConfig);
    return () => listeners.delete(setConfig);
  }, []);

  return { alertConfig: config, alert, hide };
}

// Terjemahan teks panjang dari DB (isi artikel/promo/deskripsi produk) lewat
// proxy `/api/ai` di verse-web + cache AsyncStorage. API key Gemini tetap di
// server; aplikasi tidak menyimpan kunci apa pun.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from './api';

const CACHE_KEY = 'verse_ai_tr_v1';
const MAX_ENTRIES = 300;

const mem = new Map();
const inFlight = new Map();
let loaded = false;
let saveTimer = null;

// FNV-1a 32-bit: kunci cache pendek, teks asli tetap di memori.
function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

async function loadCache() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (raw) for (const [k, v] of Object.entries(JSON.parse(raw))) mem.set(k, v);
  } catch {
    // Abaikan; cache hanya mempercepat.
  }
}

function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const entries = [...mem.entries()].slice(-MAX_ENTRIES);
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries))).catch(() => {});
  }, 800);
}

// null = gagal / server tidak terjangkau: pemanggil pakai teks asli.
export async function aiTranslate(text, targetLang = 'en') {
  if (!text || typeof text !== 'string') return null;
  const key = `${targetLang}:${hash(text)}`;
  await loadCache();
  if (mem.has(key)) return mem.get(key);
  if (inFlight.has(key)) return inFlight.get(key);

  const job = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'translate', text, targetLang }),
        signal: controller.signal,
      });
      const json = await res.json().catch(() => ({}));
      const out = typeof json?.text === 'string' ? json.text.trim() : '';
      if (res.ok && out) {
        mem.set(key, out);
        persist();
        return out;
      }
    } catch {
      // server tidak terjangkau; pakai teks asli
    } finally {
      clearTimeout(timer);
    }
    return null;
  })();

  inFlight.set(key, job);
  try {
    return await job;
  } finally {
    inFlight.delete(key);
  }
}

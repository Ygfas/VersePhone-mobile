// Terjemahan teks panjang dari DB (isi artikel/promo) lewat Gemini + cache.
// MyMemory di language-store terbatas kuota dan hasilnya kasar untuk paragraf.
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API;
const MODELS = [
  process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
];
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

// null = gagal / tidak ada API key: pemanggil pakai teks asli.
export async function aiTranslate(text, targetLang = 'en') {
  if (!text || typeof text !== 'string' || !API_KEY) return null;
  const key = `${targetLang}:${hash(text)}`;
  await loadCache();
  if (mem.has(key)) return mem.get(key);
  if (inFlight.has(key)) return inFlight.get(key);

  const job = (async () => {
    for (const model of MODELS) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text:
                        `Terjemahkan teks berikut ke bahasa Inggris. Balas HANYA hasil ` +
                        `terjemahan, tanpa tanda kutip dan tanpa penjelasan, pertahankan jeda paragraf.\n\n${text}`,
                    },
                  ],
                },
              ],
              generationConfig: { temperature: 0.2, maxOutputTokens: 4096 },
            }),
            signal: controller.signal,
          }
        );
        const json = await res.json();
        const out = json?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim();
        if (res.ok && out) {
          mem.set(key, out);
          persist();
          return out;
        }
      } catch {
        // Coba model berikutnya.
      } finally {
        clearTimeout(timer);
      }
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

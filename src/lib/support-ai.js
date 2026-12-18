// "Automasi AI" hemat token:
// 1) faq-search.js menjawab pertanyaan umum secara lokal (0 token).
// 2) Gemini hanya dipanggil kalau FAQ lokal tidak yakin — lewat proxy server
//    verse-web `/api/ai` (API key tidak lagi ada di bundle aplikasi).

import { getApiBaseUrl } from './api';

const FALLBACK =
  'Maaf ya Kak, aku belum bisa menjawab itu dengan pasti. Coba cek menu Akun > Pusat Bantuan, atau hubungi CS kami di WhatsApp +62 823-3064-5822 supaya dibantu langsung.';

export async function askSupport(messages, { timeoutMs = 20000, lang = 'id' } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'chat',
        lang,
        messages: (Array.isArray(messages) ? messages : []).slice(-8).map((m) => ({
          role: m.role,
          text: m.text,
        })),
      }),
      signal: controller.signal,
    });

    if (res.status === 429) {
      return {
        text: 'Waduh, chat sedang ramai banget. Coba kirim lagi sebentar lagi ya Kak, atau buka Pusat Bantuan di menu Akun.',
        source: 'busy',
      };
    }

    const json = await res.json().catch(() => ({}));
    const text = typeof json?.text === 'string' ? json.text.trim() : '';
    if (res.ok && text) return { text, source: 'ai' };
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[support-ai] gagal:', json?.error || res.status);
    }
    return { text: FALLBACK, source: 'error' };
  } catch (e) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn('[support-ai] gagal:', e?.message);
    return { text: FALLBACK, source: 'error' };
  } finally {
    clearTimeout(timer);
  }
}

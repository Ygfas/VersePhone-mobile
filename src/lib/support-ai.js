// "Automasi AI" hemat token:
// 1) faq-search.js menjawab pertanyaan umum secara lokal (0 token).
// 2) Gemini hanya dipanggil kalau FAQ lokal tidak yakin — dengan riwayat
//    dipotong 8 pesan dan jawaban dibatasi ~420 token.

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API;
const MODELS = [
  process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

const FAKTA = `
VersePhone: toko HP online (aplikasi mobile). Semua unit baru, bersegel, garansi resmi distributor 12 bulan.
Alur: pilih HP -> detail -> Beli Sekarang / Keranjang -> pilih alamat -> checkout -> bayar. Status pesanan: Pending (menunggu bayar), Process (diproses), Success (selesai). Riwayat ada di menu Riwayat.
Bayar: Virtual Account bank, e-wallet (GoPay, OVO, Dana, ShopeePay), QRIS, kartu kredit/debit, COD. Batas bayar 60 menit untuk non-COD. Untuk total di atas Rp 5.000.000, e-wallet/QRIS/COD tidak tersedia.
Kirim: reguler 2-4 hari kerja, ada pengiriman instan di kota tertentu. Resi muncul di detail pesanan.
Garansi/retur: klaim lewat menu Hubungi Kami dengan nomor pesanan + foto unit + video unboxing; lapor maksimal 2x24 jam untuk tukar unit cacat pabrikan.
Akun: daftar dengan email atau Google; lupa password lewat OTP 6 digit di email (berlaku 10 menit); edit profil di menu Akun.
Aplikasi: mode gelap dan pilihan bahasa Indonesia/English ada di menu Akun; Pusat Bantuan berisi puluhan pertanyaan yang bisa dicari.
CS manusia: WhatsApp +62 823-3064-5822, email versephonevp.com.`;

const SYSTEM = `Kamu adalah "Verse CS", customer service VersePhone di dalam aplikasi mobile.
Gaya bicara: ramah, hangat, sopan, senang melayani, memakai bahasa Indonesia sehari-hari dan menyapa "Kak".
Aturan:
- Jawab singkat dan jelas: 2-4 kalimat. Jangan bertele-tele, jangan pakai bullet panjang.
- Maksimal satu emoji, dan hanya kalau terasa natural.
- Hanya memakai fakta di bawah. Kalau tidak yakin, jangan mengarang: arahkan ke menu Akun > Pusat Bantuan atau WhatsApp CS.
- Jangan pernah meminta password, OTP, PIN, nomor kartu, atau data sensitif lain.
- Kalau pelanggan kesal, akui dulu masalahnya dengan empati, lalu tawarkan langkah konkret.
- Jangan menyebut dirimu AI atau model bahasa; kamu bagian dari tim VersePhone.
FAKTA LAYANAN:${FAKTA}`;

const toContents = (messages) =>
  messages.slice(-8).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }],
  }));

async function callModel(model, messages, timeoutMs, lang = 'id') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const system = lang === 'en' ? `${SYSTEM}\nIMPORTANT: reply in English.` : SYSTEM;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: toContents(messages),
          generationConfig: { temperature: 0.8, topP: 0.95, maxOutputTokens: 420 },
        }),
        signal: controller.signal,
      }
    );
    const json = await res.json();
    if (!res.ok) {
      const err = new Error(json?.error?.message || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim();
    if (!text) throw new Error('Jawaban kosong');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

const FALLBACK =
  'Maaf ya Kak, aku belum bisa menjawab itu dengan pasti. Coba cek menu Akun > Pusat Bantuan, atau hubungi CS kami di WhatsApp +62 823-3064-5822 supaya dibantu langsung.';

export async function askSupport(messages, { timeoutMs = 20000, lang = 'id' } = {}) {
  if (!API_KEY) return { text: FALLBACK, source: 'fallback' };

  let lastError = null;
  for (const model of MODELS) {
    try {
      return { text: await callModel(model, messages, timeoutMs, lang), source: 'ai', model };
    } catch (e) {
      lastError = e;
      if (e.status === 429) {
        return {
          text: 'Waduh, chat sedang ramai banget. Coba kirim lagi sebentar lagi ya Kak, atau buka Pusat Bantuan di menu Akun.',
          source: 'busy',
        };
      }
    }
  }
  if (typeof __DEV__ !== 'undefined' && __DEV__) console.warn('[support-ai] gagal:', lastError?.message);
  return { text: FALLBACK, source: 'error' };
}

import FAQS from './faq.json';
import FAQ_EN from './faq-en.json';
import { findIn, searchIn } from './faq-match';

export { FAQS };
export const KATEGORI = ['Semua', ...Array.from(new Set(FAQS.map((f) => f.kategori)))];

// FAQ versi Inggris statis (tanpa jaringan); id & kategori tetap sama.
export const FAQS_EN = FAQS.map((f) =>
  FAQ_EN[f.id] ? { ...f, q: FAQ_EN[f.id].q, a: FAQ_EN[f.id].a } : f
);

// Dipakai Pusat Bantuan. `list` opsional agar versi EN bisa dicari juga.
export const searchFaqs = (query, list = FAQS) => searchIn(list, query);

// Dipakai chat: jawaban lokal (0 token) bila yakin, null bila perlu Gemini.
export const findAnswer = (query, list = FAQS) => findIn(list, query);

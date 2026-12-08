import FAQS from './faq.json';
import { findIn, searchIn } from './faq-match';

export { FAQS };
export const KATEGORI = ['Semua', ...Array.from(new Set(FAQS.map((f) => f.kategori)))];

// Dipakai Pusat Bantuan.
export const searchFaqs = (query) => searchIn(FAQS, query);

// Dipakai chat: jawaban lokal (0 token) bila yakin, null bila perlu Gemini.
export const findAnswer = (query) => findIn(FAQS, query);

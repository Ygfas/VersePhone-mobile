// Logika pencocokan FAQ — tanpa dependensi data, supaya bisa diuji lewat Node
// (scripts/check-faq.mjs) dan dipakai ulang di app.
const STOP = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'saya', 'aku', 'itu', 'ini', 'ada',
  'nya', 'kah', 'dong', 'deh', 'sih', 'ya', 'yg', 'gimana', 'bagaimana', 'apakah',
  'apa', 'kok', 'kenapa', 'mengapa', 'bisa', 'bisakah', 'boleh', 'mau', 'ingin',
  'tolong', 'min', 'kak', 'gan', 'bang', 'halo', 'hai',
]);

export const normalize = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokens = (s) => normalize(s).split(' ').filter((t) => t.length > 2 && !STOP.has(t));

// Typo ringan tetap kena: cocokkan awalan kata (bayar ~ pembayaran).
const near = (a, b) => {
  if (a === b) return true;
  if (a.length < 4 || b.length < 4) return false;
  return a.startsWith(b) || b.startsWith(a);
};

function scoreEntry(entry, query) {
  const qt = tokens(query);
  const kw = (entry.keywords || []).flatMap((k) => normalize(k).split(' '));
  const qTokens = tokens(entry.q);
  let hits = 0;
  let score = 0;

  for (const t of qt) {
    let kwBest = 0;
    for (const k of kw) {
      if (k === t) kwBest = Math.max(kwBest, 3);
      else if (near(t, k)) kwBest = Math.max(kwBest, 2);
    }
    let qBest = 0;
    for (const w of qTokens) {
      if (w === t) qBest = Math.max(qBest, 1.5);
      else if (near(t, w)) qBest = Math.max(qBest, 1);
    }
    // Pertandingan di pertanyaan (bukan cuma keyword) menang tipis saat seri.
    if (kwBest > 0 || qBest > 0) {
      hits += 1;
      score += kwBest + qBest;
    }
  }

  const coverage = qt.length ? hits / qt.length : 0;
  const qNorm = normalize(entry.q);
  const queryNorm = normalize(query);
  const phrase = queryNorm.length > 8 && (qNorm.includes(queryNorm) || queryNorm.includes(qNorm));

  return { score: score * (0.6 + 0.4 * coverage), hits, coverage, phrase, qtLen: qt.length };
}

export function searchIn(list, query) {
  if (!normalize(query)) return list;
  return list
    .map((entry) => ({ entry, ...scoreEntry(entry, query) }))
    .filter((r) => r.phrase || r.hits > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.entry);
}

// Hanya menjawab lokal kalau yakin; selain itu null supaya diteruskan ke Gemini.
export function findIn(list, query) {
  if (normalize(query).length < 4) return null;
  let best = null;
  for (const entry of list) {
    const r = scoreEntry(entry, query);
    if (r.phrase && r.hits >= 1) return { entry, ...r };
    if (!best || r.score > best.score) best = { entry, ...r };
  }
  const confident =
    best &&
    ((best.hits >= 2 && best.coverage >= 0.34 && best.score >= 4) ||
      // satu kata kunci yang khas ("cod", "garansi") sudah cukup
      (best.hits === 1 && best.qtLen <= 2 && best.score >= 3));
  return confident ? best : null;
}

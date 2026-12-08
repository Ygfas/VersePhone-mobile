// Sumber jawaban chatbot bisa diedit di Excel/Sheets lewat CSV.
//   node scripts/faq-csv.mjs export   -> data/faq-bantuan.csv
//   node scripts/faq-csv.mjs import   -> src/lib/faq.json
// Kolom: id, kategori, pertanyaan, jawaban, keywords (pisahkan dengan |)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const JSON_PATH = path.join(ROOT, 'src/lib/faq.json');
const CSV_PATH = path.join(ROOT, 'data/faq-bantuan.csv');
const HEADER = ['id', 'kategori', 'pertanyaan', 'jawaban', 'keywords'];

const quote = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function exportCsv(faqs) {
  const lines = [HEADER.map(quote).join(',')];
  for (const f of faqs) {
    lines.push(
      [f.id, f.kategori, f.q, f.a, (f.keywords || []).join('|')].map(quote).join(',')
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

export function importCsv(text) {
  const rows = parseCsv(text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')).filter(
    (r) => r.some((c) => c.trim())
  );
  const header = rows.shift().map((h) => h.trim().toLowerCase());
  const idx = (name) => header.indexOf(name);

  return rows.map((r) => ({
    id: r[idx('id')].trim(),
    kategori: r[idx('kategori')].trim(),
    q: r[idx('pertanyaan')].trim(),
    a: r[idx('jawaban')].trim(),
    keywords: r[idx('keywords')]
      .split('|')
      .map((k) => k.trim())
      .filter(Boolean),
  }));
}

const cmd = process.argv[2];
if (cmd === 'export') {
  const faqs = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  fs.mkdirSync(path.dirname(CSV_PATH), { recursive: true });
  fs.writeFileSync(CSV_PATH, exportCsv(faqs));
  console.log(`export: ${faqs.length} FAQ -> ${path.relative(ROOT, CSV_PATH)}`);
} else if (cmd === 'import') {
  const faqs = importCsv(fs.readFileSync(CSV_PATH, 'utf8'));
  if (faqs.length < 1) throw new Error('CSV kosong / format salah');
  fs.writeFileSync(JSON_PATH, `${JSON.stringify(faqs, null, 2)}\n`);
  console.log(`import: ${faqs.length} FAQ -> ${path.relative(ROOT, JSON_PATH)}`);
} else {
  console.log('Pakai: node scripts/faq-csv.mjs export|import');
  process.exit(1);
}

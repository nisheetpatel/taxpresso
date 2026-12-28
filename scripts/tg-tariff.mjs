#!/usr/bin/env node
// Checks Thurgau's income tariff in packages/rules-tg/src/2026/tariffs.ts against the annex to the
// canton's tax law (Tabelle der Einfachen Einkommenssteuer, Stand 2025, still in force in 2026):
// docs/sources/tg/files/tg-2026-tariff-einfache-steuer.pdf, 94 pages.
//
// - Pages 1 to 93, the table: the einfache Steuer and its percentage for every 100 francs of taxable
//   income, for a person taxed alone and with the divisor of 2 (gemeinsam Besteuerte, Alleinerziehende).
//   Every row, both columns and both percentages, must equal what packages/rules-tg/src/tariff.ts
//   computes with INCOME_2026.
// - Page 94, above the table: 8 percent of what is above CHF 317'000, and the worked example.
//
// The PDF's sha256 must match docs/sources/lock.json. It is read with unpdf (packages/intake's
// dependency). The TypeScript modules are read with Node's type stripping.
//
// Usage:
//   node scripts/tg-tariff.mjs --check
//
// Dev tool. It never runs inside the extension, and the extension never reads these files.

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ID = 'tg-2026-tariff-einfache-steuer';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv.includes('--check')) {
  console.error('Usage: node scripts/tg-tariff.mjs --check (the tariff is written by hand).');
  process.exit(2);
}

const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));
const buf = await readFile(path.join(root, 'docs/sources/tg/files', `${ID}.pdf`)).catch(() => {
  throw new Error(`${ID}: run node scripts/fetch-sources.mjs --canton tg first.`);
});
if (lock[ID]?.sha256 !== createHash('sha256').update(buf).digest('hex')) {
  throw new Error(`${ID}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`);
}

/** The text of each page as lines (text items on the same baseline joined by a space). */
async function pdfLines(pdfjs, buf) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const content = await page.getTextContent();
    const rows = [];
    for (const it of content.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = it.transform[5];
      let row = rows.find((r) => Math.abs(r.y - y) <= 2);
      if (!row) rows.push((row = { y, cells: [] }));
      row.cells.push({ x: it.transform[4], text: it.str.trim() });
    }
    rows.sort((a, b) => b.y - a.y);
    pages.push(
      rows.map((r) =>
        r.cells
          .sort((a, b) => a.x - b.x)
          .map((c) => c.text)
          .join(' '),
      ),
    );
  }
  return pages;
}

/** "317'000" -> 317000. */
const francs = (s) => Number(s.replace(/['’]/g, ''));
/** "22'821.00" -> 2282100 centimes; a dash is no tax. */
const centimesOf = (s) => {
  if (/^[—–-]$/.test(s)) return 0;
  const m = /^(\d{1,3}(?:['’]\d{3})*)\.(\d{2})$/.exec(s);
  if (!m) throw new Error(`Not an amount: ${JSON.stringify(s)}`);
  return francs(m[1]) * 100 + Number(m[2]);
};
const ROW =
  /^Fr\. ([\d'’]+) (?:Fr\. )?(\S+) (\d+\.\d{4}%|[—–-]) (?:Fr\. )?(\S+) (\d+\.\d{4}%|[—–-])$/;

const require = createRequire(path.join(root, 'packages', 'intake', 'package.json'));
const { getResolvedPDFJS } = await import(pathToFileURL(require.resolve('unpdf')).href);
const pages = await pdfLines(await getResolvedPDFJS(), buf);
const src = path.join(root, 'packages', 'rules-tg', 'src');
const tariff = await import(pathToFileURL(path.join(src, 'tariff.ts')).href);
const { INCOME_2026 } = await import(pathToFileURL(path.join(src, '2026', 'tariffs.ts')).href);

const rows = [];
for (const [n, lines] of pages.entries()) {
  for (const line of lines) {
    const m = ROW.exec(line);
    if (m) rows.push({ page: n + 1, income: francs(m[1]), printed: m.slice(2) });
  }
}
rows.forEach((r, i) => {
  if (r.income !== 12_000 + 100 * i) throw new Error(`p. ${r.page}: ${r.income} out of order.`);
});
if (rows.at(-1)?.income !== 317_000) throw new Error('The table does not end at 317,000.');

/** The rate as the table prints it: four decimals of a percent; nothing when there is no tax. */
const pct = (rate) => (rate.num ? `${tariff.fourDecimals(rate)}%` : '');
const printedPct = (s) => (/^\d/.test(s) ? s : '');
const wrong = [];
for (const r of rows) {
  const s = tariff.incomeTariffTax(INCOME_2026.value, r.income * 100, false);
  const c = tariff.incomeTariffTax(INCOME_2026.value, r.income * 100, true);
  const [a, ap, b, bp] = r.printed;
  if (
    s.tax !== centimesOf(a) ||
    c.tax !== centimesOf(b) ||
    pct(s.rate) !== printedPct(ap) ||
    pct(c.rate) !== printedPct(bp)
  )
    wrong.push({ ...r, got: [s.tax, pct(s.rate), c.tax, pct(c.rate)] });
}

// Page 94: the rule above the table, and its example.
const last = pages.at(-1).join(' ');
for (const need of ['ist für den Mehrbetrag 8% hinzuzurechnen', "Fr. 46'922.20"]) {
  if (!last.includes(need)) throw new Error(`p. ${pages.length}: no "${need}".`);
}
const example = tariff.incomeTariffTax(INCOME_2026.value, 65_000_000, true);
if (example.tax !== 4_692_220 || INCOME_2026.value.topRate !== 80) wrong.push({ example });

if (wrong.length) {
  console.error(`${ID}: ${wrong.length} of ${rows.length} rows differ, the first ones:`);
  for (const w of wrong.slice(0, 10)) console.error(JSON.stringify(w));
  process.exit(1);
}
console.log(
  `${ID}: all ${rows.length} rows (CHF 12,000 to 317,000, both columns, amounts and percentages) and the example of p. 94 equal packages/rules-tg/src/tariff.ts with INCOME_2026.`,
);

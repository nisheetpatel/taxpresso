#!/usr/bin/env node
// Checks Neuchâtel's two scales in packages/rules-ne/src/2026/tariffs.ts against every row of the
// canton's printed tables of the base tax: docs/sources/ne/files/ne-2025-tariff-revenu-pp.pdf (172
// pages, one row per CHF 100 of income from 7,800 to 1,000,000, "applicable dès le 1er janvier
// 2024", the scale of 2024 to 2026) and ne-2025-tariff-fortune-pp.pdf (24 pages, one row per
// CHF 1,000 of wealth from 51,000 to 1,000,000).
//
// For each row and column (alone, married or single parent) it checks the tax to 5 centimes and the
// average rate printed next to it (four decimals of a percent for income, of a per mille for
// wealth), with the package's own functions (src/tariff.ts), and that the rows are complete. The
// PDFs' sha256 must match docs/sources/lock.json. Their text is read with unpdf (packages/intake's
// dependency); the modules are read with Node's type stripping.
//
// Usage:
//   node scripts/ne-tariff.mjs --check
//
// Dev tool. It never runs inside the extension, and the extension never reads these files.

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TABLES = [
  { id: 'ne-2025-tariff-revenu-pp', scale: 'INCOME_2026', first: 7_800, perRate: 1 },
  { id: 'ne-2025-tariff-fortune-pp', scale: 'WEALTH_2026', first: 51_000, perRate: 10 },
];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const filesDir = path.join(root, 'docs', 'sources', 'ne', 'files');
if (!process.argv.includes('--check')) {
  console.error('Usage: node scripts/ne-tariff.mjs --check (the scales are written by hand).');
  process.exit(2);
}

async function verified(id, lock) {
  const buf = await readFile(path.join(filesDir, `${id}.pdf`)).catch(() => {
    throw new Error(`${id}: run node scripts/fetch-sources.mjs --canton ne first.`);
  });
  const sha256 = createHash('sha256').update(buf).digest('hex');
  if (lock[id]?.sha256 !== sha256) {
    throw new Error(
      `${id}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`,
    );
  }
  return buf;
}

/** Each page's lines, top to bottom, their text left to right, joined with a space. */
async function pdfLines(pdfjs, buf) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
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

/** "10,400 54.95 0.5285 0.00 0.0000": the amount, each column's tax and average rate. */
const ROW = /^(\d[\d,]*) (\d[\d,]*\.\d{2}) (\d+\.\d{4}) (\d[\d,]*\.\d{2}) (\d+\.\d{4})$/;
const digits = (s) => Number(s.replace(/[,.]/g, ''));

const require = createRequire(path.join(root, 'packages', 'intake', 'package.json'));
const { getResolvedPDFJS } = await import(pathToFileURL(require.resolve('unpdf')).href);
const pdfjs = await getResolvedPDFJS();
const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));
const src = path.join(root, 'packages', 'rules-ne', 'src');
const tariffs = await import(pathToFileURL(path.join(src, '2026', 'tariffs.ts')).href);
const { baseTax, rateOf, rounded } = await import(pathToFileURL(path.join(src, 'tariff.ts')).href);

let failed = false;
for (const t of TABLES) {
  const scale = tariffs[t.scale].value;
  const pages = await pdfLines(pdfjs, await verified(t.id, lock));
  const problems = [];
  const listed = new Map(scale.printed.map(([c, column, tax]) => [`${c} ${column}`, tax]));
  let next = t.first;
  for (const [n, lines] of pages.entries()) {
    for (const line of lines) {
      const m = ROW.exec(line);
      if (!m) continue;
      const chf = Number(m[1].replaceAll(',', ''));
      const at = `p. ${n + 1}, CHF ${chf}`;
      if (chf !== next) problems.push(`${at}: expected the row of CHF ${next}`);
      next = chf + scale.step;
      for (const [column, tax, rate] of [
        ['single', m[2], m[3]],
        ['family', m[4], m[5]],
      ]) {
        const family = column === 'family';
        const ours = baseTax(scale, chf * 100, family);
        if (ours !== digits(tax)) problems.push(`${at} ${column}: ${tax}, scale ${ours / 100}`);
        // The page prints four decimals; the wealth table's are per mille.
        const r = rateOf(scale, chf * 100, family);
        const fine = rounded({ num: r.num * BigInt(t.perRate), den: r.den });
        if (fine !== digits(rate)) problems.push(`${at} ${column}: rate ${rate}, scale ${fine}`);
        listed.delete(`${chf} ${column}`);
      }
    }
  }
  if (next !== scale.lastRow + scale.step) problems.push(`the rows stop before CHF ${next}`);
  for (const key of listed.keys()) problems.push(`printed ${key}: no such row`);
  if (problems.length) {
    failed = true;
    console.error(
      `${t.id} differs from ${t.scale} (${problems.length}):\n  ${problems.slice(0, 20).join('\n  ')}`,
    );
  } else {
    const rows = (scale.lastRow - t.first) / scale.step + 1;
    console.log(
      `${t.id}: all ${rows} rows, both columns, match ${t.scale} (${scale.printed.length} listed as printed otherwise than the scale gives).`,
    );
  }
}
if (failed) process.exit(1);

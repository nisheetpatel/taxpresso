#!/usr/bin/env node
// Turns the Mietwertansätze of Lucerne's guide into packages/rules-lu/src/2026/rental-rates.ts: the
// share, in tenths of a percent, that brings the Mietwert of a valuation notice to the tax year, by
// group of communes, year of the last full valuation and year of the building; and each commune's
// group.
//
// Input: docs/sources/lu/files/lu-2026-guide-wegleitung.pdf (p. 56 and 57, eleven tables and the
// list of communes), downloaded by scripts/fetch-sources.mjs. Its sha256 must match
// docs/sources/lock.json. Each row is matched to the heading ("Gemeinden Gruppe 5") printed above
// it. A commune of the year's rate table without a group stops the script; a former commune of the
// list that has since merged (Honau) is kept in FORMER, with the commune it is part of.
//
// Usage:
//   node scripts/lu-rental-values.mjs            write the file
//   node scripts/lu-rental-values.mjs --check    fail if the data differs from the document
//
// Dev tool. It never runs inside the extension, and the extension never reads these files.

import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as prettier from 'prettier';

const YEAR = 2026;
const ID = `lu-${YEAR}-guide-wegleitung`;
const PAGES = [56, 57];
const GROUPS = 11;
/** Former communes the list still names, and the commune each is part of now. */
const FORMER = { Honau: 'Root' };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));
const file = path.join(root, 'docs', 'sources', 'lu', 'files', `${ID}.pdf`);
const buf = await readFile(file).catch(() => {
  throw new Error(`${ID}: run node scripts/fetch-sources.mjs --canton lu first.`);
});
if (lock[ID]?.sha256 !== createHash('sha256').update(buf).digest('hex')) {
  throw new Error(`${ID}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`);
}

const require = createRequire(path.join(root, 'packages', 'intake', 'package.json'));
const { getResolvedPDFJS } = await import(pathToFileURL(require.resolve('unpdf')).href);
const pdfjs = await getResolvedPDFJS();
const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;

const tenths = (s) => (/^[–-]$/.test(s) ? null : Number(s.replace(',', '')));
const groups = new Map();
let list = '';
for (const n of PAGES) {
  const content = await (await doc.getPage(n)).getTextContent();
  const items = content.items
    .filter((it) => 'str' in it && it.str.trim())
    .map((it) => ({ x: it.transform[4], y: it.transform[5], text: it.str }));
  const lines = [];
  for (const it of items) {
    let line = lines.find((l) => Math.abs(l.y - it.y) <= 2);
    if (!line) lines.push((line = { y: it.y, cells: [] }));
    line.cells.push(it);
  }
  lines.sort((a, b) => b.y - a.y);
  const heads = [];
  for (const line of lines) {
    line.cells.sort((a, b) => a.x - b.x);
    let text = '';
    const at = [];
    for (const c of line.cells) {
      if (text) text += ' ';
      for (const ch of c.text) {
        at.push([text.length, c.x]);
        text += ch;
      }
    }
    const xOf = (i) => at.filter(([p]) => p <= i).at(-1)[1];
    for (const m of text.matchAll(/Gemeinden Gruppe (\d+)/g)) {
      heads.push({ group: Number(m[1]), x: xOf(m.index), y: line.y });
    }
    const row =
      /(1997 ?\/ ?1998|1999 ?\/ ?2000|ab 2017|20\d\d) +(\d{2,3},\d) +(\d{2,3},\d) +(–|-|\d{2,3},\d)/g;
    for (const m of text.matchAll(row)) {
      const x = xOf(m.index);
      const above = heads.filter((h) => h.y > line.y && Math.abs(h.x - x) < 60);
      const head = above.sort((a, b) => a.y - b.y)[0];
      if (!head) throw new Error(`${ID} p. ${n}: no heading above "${m[0]}".`);
      const label = m[1].replace(/ /g, '');
      const from = label.startsWith('ab') ? 2017 : Number(label.slice(0, 4));
      if (!groups.has(head.group)) groups.set(head.group, []);
      groups.get(head.group).push([from, [m[2], m[3], m[4]].map(tenths)]);
    }
    list += ` ${text} |`;
  }
}

const YEARS = [1997, 1999, ...Array.from({ length: 17 }, (_, i) => 2001 + i)];
for (let g = 1; g <= GROUPS; g++) {
  const rows = groups.get(g) ?? [];
  if (JSON.stringify(rows.map((r) => r[0])) !== JSON.stringify(YEARS)) {
    throw new Error(`${ID}: group ${g} has the rows ${rows.map((r) => r[0]).join(', ')}.`);
  }
  for (const [from, cells] of rows) {
    if ((cells[2] === null) !== from < 2008) throw new Error(`${ID}: group ${g}, ${from}.`);
    if (cells.some((c) => c !== null && (c < 1000 || c > 1400))) throw new Error(`${ID}: ${from}.`);
    if (from === 2017 && cells.some((c) => c !== 1000)) throw new Error(`${ID}: ${g}, from 2017.`);
  }
}

const table = await readFile(
  path.join(root, 'packages', 'rules-lu', 'src', String(YEAR), 'communes.ts'),
  'utf8',
);
const names = [...table.matchAll(/^ {6}name: (?:'([^']+)'|"([^"]+)"),$/gm)].map(
  (m) => m[1] ?? m[2],
);
if (names.length < 70) throw new Error(`Only ${names.length} communes in rules-lu's rate table.`);
const groupOf = (name) => {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hits = [...list.matchAll(new RegExp(`(?<=[\\s|])${esc} +(\\d{1,2})(?=[\\s|])`, 'g'))];
  const found = new Set(hits.map((m) => Number(m[1])).filter((g) => g >= 1 && g <= GROUPS));
  if (found.size !== 1) throw new Error(`${ID}: ${name} has ${found.size} groups.`);
  return [...found][0];
};
const byName = Object.fromEntries(names.map((name) => [name, groupOf(name)]));
const former = Object.fromEntries(
  Object.entries(FORMER).map(([name, now]) => {
    if (names.includes(name) || !names.includes(now)) throw new Error(`${name}: check FORMER.`);
    return [now, { name, group: groupOf(name) }];
  }),
);

const out = path.join(root, 'packages', 'rules-lu', 'src', String(YEAR), 'rental-rates.ts');
const rowsOf = (g) => JSON.stringify(groups.get(g).filter(([from]) => from < 2017));
const source =
  `// Lucerne's Mietwertansätze for tax year ${YEAR}: the share of the notice's Mietwert, in tenths of a\n` +
  `// percent (132,3 % -> 1323), by group of communes and year of the last full valuation (each row\n` +
  `// from its year on; 100 % from 2017 on), for a building of 1991 or before, of 1992 to 2007, and of\n` +
  `// 2008 or after. Generated by scripts/lu-rental-values.mjs from ${ID};\n` +
  `// do not edit, re-run the script.\n` +
  `import type { Cited } from '@taxpresso/rules-ch';\n\n` +
  `type Row = readonly [from: number, rates: readonly [number, number, number | null]];\n\n` +
  `export const RENTAL_RATES_${YEAR}: Cited<Readonly<Record<number, readonly Row[]>>> = {\n` +
  `  source: '${ID} p. 56 and 57 (Mietwertansätze ${YEAR})',\n` +
  `  // prettier-ignore\n  value: {\n` +
  Array.from({ length: GROUPS }, (_, i) => `    ${i + 1}: ${rowsOf(i + 1)},\n`).join('') +
  `  },\n};\n\n` +
  `/** Each commune's group. */\n` +
  `export const RENTAL_GROUPS_${YEAR}: Cited<Readonly<Record<string, number>>> = {\n` +
  `  source: '${ID} p. 56 and 57 (Gemeinde, Gruppe)',\n  value: ${JSON.stringify(byName)},\n};\n\n` +
  `/** A former commune with a group of its own, by the commune it is part of now. */\n` +
  `export const RENTAL_FORMER_${YEAR}: Cited<Readonly<Record<string, { name: string; group: number }>>> = {\n` +
  `  source: '${ID} p. 56 (Gemeinde, Gruppe)',\n  value: ${JSON.stringify(former)},\n};\n`;
const text = await prettier.format(source, {
  ...(await prettier.resolveConfig(out)),
  parser: 'typescript',
});
if (!check) {
  await writeFile(out, text);
  console.log(`${path.relative(root, out)}: ${GROUPS} groups, ${names.length} communes.`);
} else if ((await readFile(out, 'utf8').catch(() => '')) !== text) {
  console.error(`${path.relative(root, out)} differs from the official table.`);
  process.exitCode = 1;
} else {
  console.log(`${path.relative(root, out)}: same as the official table.`);
}

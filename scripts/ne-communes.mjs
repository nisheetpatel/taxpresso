#!/usr/bin/env node
// Turns Neuchâtel's official table of tax coefficients into packages/rules-ne/src/2026/communes.ts:
// for each commune of 2026 its federal number (BFS), its name and its coefficient on the base tax
// (impôt de base), in percent, the same for income and wealth (LCdir art. 3). Percentages are
// stored in hundredths (65 -> 6500).
//
// Inputs:
// - docs/sources/ne/files/ne-na-tariff-coefficients-baremes-page.html, the canton's page
//   "Coefficients et barèmes", downloaded by scripts/fetch-sources.mjs (its sha256 must match
//   docs/sources/lock.json): under "Années 2024 à 2026", one row per commune (No, Commune, 2026,
//   2025, 2024), the canton first ("État"), and a merged commune as "Voir sous ...";
// - test/golden/estv/ne-2026.json, the federal calculator's list of the canton's communes: the
//   canton's page has its own numbers, so the federal ones come from there, matched by name
//   ("Cressier" is "Cressier (NE)"). Its multipliers are compared: where the two differ, the
//   canton's own table is the one kept, and the difference is printed.
// The script fails if a commune is in one list and not in the other, or if the canton's own
// coefficient isn't the one of the tariffs module (the decree's, RSN 631.00).
//
// Usage:
//   node scripts/ne-communes.mjs              write the data
//   node scripts/ne-communes.mjs --check      fail if the data differs from the files
//
// Dev tool. It never runs inside the extension, and the extension never reads these files.

import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as prettier from 'prettier';

const YEAR = 2026;
const PAGE = 'ne-na-tariff-coefficients-baremes-page';
const TITLE = 'Années 2024 à 2026';
/** Names the canton's page writes otherwise than the federal list. */
const FEDERAL_NAME = { Cressier: 'Cressier (NE)' };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));
const buf = await readFile(path.join(root, 'docs', 'sources', 'ne', 'files', `${PAGE}.html`)).catch(
  () => {
    throw new Error(`${PAGE}: run node scripts/fetch-sources.mjs --canton ne first.`);
  },
);
if (lock[PAGE]?.sha256 !== createHash('sha256').update(buf).digest('hex')) {
  throw new Error(
    `${PAGE}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`,
  );
}

const text = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\u200b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const html = buf.toString('utf8');
const heading = [...html.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].find((m) => text(m[1]) === TITLE);
if (!heading) throw new Error(`${PAGE}: no table "${TITLE}".`);
const table = /<table[\s\S]*?<\/table>/.exec(html.slice(heading.index))[0];
const rows = [...table.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((r) =>
  [...r[0].matchAll(/<t[dh][\s\S]*?<\/t[dh]>/g)].map((c) => text(c[0])),
);
if (rows[0].join('|') !== 'No|Commune|2026|2025|2024') {
  throw new Error(`${PAGE}: unexpected columns ${rows[0].join(', ')}.`);
}

const golden = JSON.parse(
  await readFile(path.join(root, 'test', 'golden', 'estv', `ne-${YEAR}.json`), 'utf8'),
);
const federal = new Map(golden.rates.map((r) => [r.name, r]));

const communes = [];
let canton;
for (const [, name, coefficient] of rows.slice(1)) {
  if (/^Voir sous /.test(coefficient)) continue;
  if (!/^\d{2,3}$/.test(coefficient)) {
    throw new Error(`${PAGE}: ${name}: "${coefficient}" isn't a coefficient.`);
  }
  if (name === 'État') {
    canton = Number(coefficient);
    continue;
  }
  const f = federal.get(FEDERAL_NAME[name] ?? name);
  if (!f) throw new Error(`${name}: not in the federal list of the canton's communes.`);
  federal.delete(f.name);
  if (f.income.commune !== Number(coefficient) || f.wealth.commune !== Number(coefficient)) {
    console.log(
      `${name}: the canton's table says ${coefficient} %, the federal calculator ${f.income.commune} %. Kept: the canton's.`,
    );
  }
  communes.push({ bfs: f.bfs, name: f.name, rate: Number(coefficient) * 100 });
}
if (federal.size) {
  throw new Error(`Not in the canton's table: ${[...federal.keys()].join(', ')}.`);
}
communes.sort((a, b) => a.bfs - b.bfs);

const tariffs = await import(
  pathToFileURL(path.join(root, 'packages', 'rules-ne', 'src', String(YEAR), 'tariffs.ts')).href
);
if (tariffs[`COEFFICIENT_${YEAR}`].value !== canton * 100) {
  throw new Error(`The canton's coefficient is ${canton} % on the page, not the module's.`);
}

const out = path.join(root, 'packages', 'rules-ne', 'src', String(YEAR), 'communes.ts');
const code = await prettier.format(
  `// Neuchâtel's communes for tax year ${YEAR}: the federal number (BFS), the name, and the communal
// coefficient on the income and wealth tax, in hundredths of a percent of the base tax (65 % ->
// 6500). Generated by scripts/ne-communes.mjs; do not edit, re-run the script.
import type { Cited } from '@taxpresso/rules-ch';
import type { NeCommune } from '../communes.js';

export const COMMUNES_${YEAR}: Cited<readonly NeCommune[]> = {
  source:
    '${PAGE} (table "${TITLE}", column ${YEAR}); ne-na-law-lcdir art. 3 (p. 2), art. 266 and 267 (p. 96), art. 268 (p. 97)',
  value: ${JSON.stringify(communes)},
};
`,
  { ...(await prettier.resolveConfig(out)), parser: 'typescript' },
);
if (check) {
  if ((await readFile(out, 'utf8')) !== code) {
    console.error(`${path.relative(root, out)} differs from the canton's table.`);
    process.exit(1);
  }
  console.log(
    `${path.relative(root, out)}: ${communes.length} communes, as the canton prints them.`,
  );
} else {
  await writeFile(out, code);
  console.log(`${path.relative(root, out)}: ${communes.length} communes.`);
}

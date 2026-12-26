#!/usr/bin/env node
// Turns Jura's yearly table "Quotités d'impôt des communes et taux impôts <year>" into
// packages/rules-ju/src/<year>/communes.ts: for each commune its federal number (BFS), its name and
// district, its quotité (stored in hundredths, 2.10 -> 210), its yearly property tax (taxe
// immobilière, hundredths of a per mille) and the Catholic church tax in percent of the State's tax
// (hundredths of a percent); and the Reformed rate, the same everywhere.
//
// Inputs:
// - docs/sources/ju/files/ju-<year>-communal-rates.pdf, downloaded by scripts/fetch-sources.mjs, its
//   sha256 checked against docs/sources/lock.json, read with unpdf (packages/intake's dependency).
//   A row is N°, commune, quotité, taxe immobilière, taux cath., taux réf., PMO rate and shares.
//   A merged commune has a row for each former commune whose Catholic rate differs, its name
//   shortened in brackets ("Haute-Sorne (Courf.)"): PARTS gives those names in full.
// - test/golden/estv/ju-<year>.json, the federal calculator's list of the canton's communes
//   (scripts/estv-cantons-golden.mjs), for the federal numbers and names, which the canton's table
//   lacks. Every commune must be in both, with the same quotité, or the script fails.
//
// Usage:
//   node scripts/ju-communes.mjs              every year in YEARS
//   node scripts/ju-communes.mjs --check      fail if the data differs from the files
//
// Dev tool. It never runs inside the extension, and the extension never reads these files.

import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as prettier from 'prettier';

const YEARS = [2026];
const ID = (year) => `ju-${year}-communal-rates`;

/** The table's shortened names of former communes, in full. */
const PARTS = {
  'Courf.': 'Courfaivre',
  Glovelier: 'Glovelier',
  Sceut: 'Sceut',
  Soulce: 'Soulce',
  Underv: 'Undervelier',
  Corban: 'Corban',
  Montsevelier: 'Montsevelier',
  Vermes: 'Vermes',
  'Ep.-Ep.': 'Epauvillers-Epiquerez',
  Montfave: 'Montfavergier',
  'Cer. Veus./ Le Peu.': 'Le Cerneux-Veusil, Le Peuchapatte',
  Beur: 'Beurnevésin',
  Bonf: 'Bonfol',
  Buix: 'Buix',
  'Monti.': 'Montignez',
};
/** Names the canton's table writes otherwise than the federal list. */
const FEDERAL_NAME = { 'Le Genevez': 'Les Genevez', 'St-Brais': 'Saint-Brais' };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

async function verified(id, lock) {
  const buf = await readFile(path.join(root, 'docs', 'sources', 'ju', 'files', `${id}.pdf`)).catch(
    () => {
      throw new Error(`${id}: run node scripts/fetch-sources.mjs --canton ju first.`);
    },
  );
  const sha256 = createHash('sha256').update(buf).digest('hex');
  if (lock[id]?.status !== 'ok' || lock[id].sha256 !== sha256) {
    throw new Error(
      `${id}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`,
    );
  }
  return buf;
}

/** The text of each page as lines, top to bottom; items of one line within `slack` points. */
async function pdfLines(pdfjs, buf, slack) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    const rows = [];
    for (const it of content.items) {
      if (!('str' in it) || !it.str.trim()) continue;
      const y = it.transform[5];
      let row = rows.find((r) => Math.abs(r.y - y) <= slack);
      if (!row) rows.push((row = { y, cells: [] }));
      row.cells.push({ x: it.transform[4], y, text: it.str.trim() });
    }
    rows.sort((a, b) => b.y - a.y);
    pages.push(
      rows.map((r) =>
        r.cells
          // A name broken over two lines stands in one column, the upper line first.
          .sort((a, b) => Math.round(a.x) - Math.round(b.x) || b.y - a.y)
          .map((c) => c.text)
          .join(' ')
          .replace(/\s+/g, ' '),
      ),
    );
  }
  return pages;
}

const hundredths = (s) => Math.round(Number(s) * 100);
const fold = (s) =>
  s
    .replace(/\s*\(JU\)$/, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const ROW =
  /^(\d{3}) (.+?) (\d\.\d{2}) (\d\.\d{2}) (\d{1,2}\.\d{2}) (\d\.\d{2}) (\d\.\d{2}) (\d{2}\.\d{2}) (\d{1,2}\.\d{2})$/;

/** Every row of the table, checked: { n, commune, part, district, rate, propertyTax, catholic, reformed }. */
function tableRows(pages, id, year) {
  const rows = [];
  for (const [i, lines] of pages.entries()) {
    const where = `${id} p. ${i + 1}`;
    if (!lines.some((l) => l.includes(`TAUX IMPOTS ${year}`))) throw new Error(`${where}: title.`);
    const district = lines.map((l) => /^District (?:de |des )(.+)$/.exec(l)?.[1]).find(Boolean);
    if (!district) throw new Error(`${where}: no district.`);
    if (!lines.some((l) => /en % de l'impôt d'Etat/.test(l.replaceAll('’', "'"))))
      throw new Error(`${where}: the church columns' heading.`);
    for (const line of lines) {
      if (!/^\d{3} /.test(line)) continue;
      const m = ROW.exec(line);
      if (!m) throw new Error(`${where}: unread row ${JSON.stringify(line)}.`);
      const [, n, name, rate, property, catholic, reformed, legal, shareC, shareR] = m;
      // The two churches' shares of the companies' tax make 100 %, their mean the column before.
      if (hundredths(shareC) + hundredths(shareR) !== 10_000) throw new Error(`${where}: ${line}.`);
      const [, commune, part] = /^(.+?)(?: \((.+)\))?$/.exec(name);
      if (part && !PARTS[part]) throw new Error(`${where}: unknown former commune "${part}".`);
      rows.push({
        n,
        commune: FEDERAL_NAME[commune] ?? commune,
        part: part && PARTS[part],
        district,
        rate: hundredths(rate),
        propertyTax: hundredths(property),
        catholic: hundredths(catholic),
        reformed: hundredths(reformed),
        legal,
      });
    }
  }
  return rows;
}

const require = createRequire(path.join(root, 'packages', 'intake', 'package.json'));
const { getResolvedPDFJS } = await import(pathToFileURL(require.resolve('unpdf')).href);
const pdfjs = await getResolvedPDFJS();
const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));

let differs = false;
for (const year of YEARS) {
  const id = ID(year);
  const rows = tableRows(await pdfLines(pdfjs, await verified(id, lock), 5), id, year);
  const estv = JSON.parse(
    await readFile(path.join(root, 'test', 'golden', 'estv', `ju-${year}.json`), 'utf8'),
  );
  const reformed = new Set(rows.map((r) => r.reformed));
  if (reformed.size !== 1) throw new Error(`${id}: the Reformed rate differs between communes.`);

  const byName = Map.groupBy(rows, (r) => fold(r.commune));
  const communes = estv.rates.map(({ bfs, name, income }) => {
    const own = byName.get(fold(name));
    if (!own) throw new Error(`${id}: ${name} (${bfs}) is not in the canton's table.`);
    byName.delete(fold(name));
    // The row without a former commune first: it stands for the rest of the merged commune.
    own.sort((a, b) => Number(Boolean(a.part)) - Number(Boolean(b.part)));
    const [first] = own;
    if (own.some((r) => r.rate !== first.rate || r.propertyTax !== first.propertyTax))
      throw new Error(`${id}: ${name} has two rates.`);
    if (first.rate !== income.commune)
      throw new Error(`${id}: ${name} ${first.rate}, the federal calculator ${income.commune}.`);
    const same = own.every((r) => r.catholic === first.catholic);
    return {
      bfs,
      name,
      district: first.district,
      rate: first.rate,
      propertyTax: first.propertyTax,
      ...(same
        ? { catholic: first.catholic }
        : { parts: own.map((r) => ({ name: r.part ?? r.commune, catholic: r.catholic })) }),
    };
  });
  if (byName.size) throw new Error(`${id}: not in the federal list: ${[...byName.keys()]}.`);

  const text = `// Jura's communes for tax year ${year}: the federal number (BFS), the name and district, the quotité on
// income and wealth in hundredths (2.10 -> 210), the yearly property tax (taxe immobilière) in
// hundredths of a per mille, and the Catholic church tax in hundredths of a percent of the State's
// tax, by former commune (\`parts\`) where a merged commune has several.
// Generated by scripts/ju-communes.mjs; do not edit, re-run the script.
import type { Cited } from '@taxpresso/rules-ch';
import type { JuCommunes } from '../communes.js';

export const COMMUNES_${year}: Cited<JuCommunes> = {
  source: '${id} p. 1 to ${new Set(rows.map((r) => r.district)).size} (quotité, taxe immobilière, impôts ecclésiastiques en % de l’impôt d’Etat); ju-2026-law-li art. 105 and 106 (p. 63)',
  value: ${JSON.stringify({ reformed: [...reformed][0], communes })},
};
`;
  const file = path.join(root, 'packages', 'rules-ju', 'src', String(year), 'communes.ts');
  const config = await prettier.resolveConfig(file);
  const formatted = await prettier.format(text, { ...config, filepath: file });
  const parts = communes.filter((c) => c.parts).length;
  console.log(`${year}: ${communes.length} communes from ${rows.length} rows, ${parts} with parts`);
  if (check) {
    if ((await readFile(file, 'utf8')) !== formatted) {
      console.error(`${path.relative(root, file)} differs from the official table.`);
      differs = true;
    }
  } else {
    await writeFile(file, formatted);
  }
}
if (differs) process.exit(1);

#!/usr/bin/env node
// Turns the official source-tax tariff files into data/<canton>/<year>/source-tax/tariffs.json:
// the progressive tariffs A, B, C and H (barèmes de perception, Quellensteuertarife), packed, with
// where they come from. Geneva in compactTariff's form (2025 and 2026); the other cantons
// (2026) in packTables' form, which also takes their minimum tax, their first row at 1 franc and
// the rates that go down (packages/rules-ch/src/source-tax/pack.ts).
//
// Input: docs/sources/<c>/files/<c>-<year>-source-tariff-ascii.zip (tarjj<c>.txt, the ESTV record
// format ch-na-is-recordformat-salaires), downloaded by scripts/fetch-sources.mjs. Its sha256 must
// match docs/sources/lock.json, so the data always says which file it was read from.
//
// For the other cantons, every row decoded from what was packed is compared with the file before
// anything is written, and the file's digest, its number of rows and a sample of them go to
// packages/rules-ch/test/source-tax/official-2026.json, which the tests hold the data against (the
// files themselves are not in git).
//
// Usage:
//   node scripts/source-tax-tables.mjs                 Geneva, every year, and the other cantons
//   node scripts/source-tax-tables.mjs --canton zh     one canton
//   node scripts/source-tax-tables.mjs --year 2026     one year
//   node scripts/source-tax-tables.mjs --check         fail if the data differs from the files
//   node scripts/source-tax-tables.mjs --files <dir>   another docs/sources folder to read from
//
// Dev tool (Node 22.18 or later: it imports the TypeScript reader directly). It never runs inside
// the extension, and the extension never reads these files: it ships the JSON.

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as prettier from 'prettier';
import { compactTariff, parseTariffFile } from '../packages/rules-ch/src/source-tax/ascii.ts';
import {
  packTables,
  rowLine,
  tableRows,
  unpackTables,
} from '../packages/rules-ch/src/source-tax/pack.ts';

const YEARS = [2025, 2026];
/** The tariffs Taxpresso uses (RISP art. 1 al. 1 let. a, b, c, h): A0 to A5, B0 to B5, C0 to C5, H1 to H5. */
const WANTED = /^[ABCH]\d[NY]$/;
const EXPECTED = [
  ...['A', 'B', 'C'].flatMap((t) => [0, 1, 2, 3, 4, 5].map((n) => `${t}${n}`)),
  ...[1, 2, 3, 4, 5].map((n) => `H${n}`),
];

/** The other cantons (2026): A0 to A6, B0 to B6, C0 to C6, H1 to H6. */
const CANTONS = [
  'ag',
  'be',
  'bl',
  'bs',
  'fr',
  'ju',
  'lu',
  'ne',
  'sg',
  'so',
  'tg',
  'ti',
  'vd',
  'vs',
  'zg',
  'zh',
];
const CANTON_YEAR = 2026;
const CANTON_CODES = [
  ...['A', 'B', 'C'].flatMap((t) => [0, 1, 2, 3, 4, 5, 6].map((n) => `${t}${n}`)),
  ...[1, 2, 3, 4, 5, 6].map((n) => `H${n}`),
];
/** Rows of the sample the tests compare one by one: these per canton, spread over the file. */
const SAMPLE = 40;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const check = args.includes('--check');
const yearArg = option('--year') ? Number(option('--year')) : undefined;
const cantonArg = option('--canton')?.toLowerCase();
const filesDir = path.resolve(option('--files') ?? path.join(root, 'docs', 'sources'));

/** The one text file inside a ZIP archive (stored or deflated). */
function unzipOne(buf) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('Not a ZIP file.');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Broken ZIP directory.');
    const nameLength = buf.readUInt16LE(p + 28);
    entries.push({
      method: buf.readUInt16LE(p + 10),
      size: buf.readUInt32LE(p + 24),
      compressed: buf.readUInt32LE(p + 20),
      offset: buf.readUInt32LE(p + 42),
      name: buf.toString('latin1', p + 46, p + 46 + nameLength),
    });
    p += 46 + nameLength + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  if (entries.length !== 1)
    throw new Error(`Expected one file in the ZIP, found ${entries.length}.`);
  const e = entries[0];
  const local = e.offset;
  if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error('Broken ZIP entry.');
  const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
  const raw = buf.subarray(start, start + e.compressed);
  const data = e.method === 8 ? inflateRawSync(raw) : e.method === 0 ? raw : undefined;
  if (!data) throw new Error(`Unsupported ZIP compression ${e.method}.`);
  if (data.length !== e.size) throw new Error('ZIP entry has the wrong size.');
  return { name: e.name, text: data.toString('latin1') };
}

/** An official file, read and checked: the canton and the year it is for, and its lock entry. */
async function officialFile(canton, year, lock) {
  const id = `${canton}-${year}-source-tariff-ascii`;
  const file = path.join(filesDir, canton, 'files', `${id}.zip`);
  const zip = await readFile(file).catch(() => {
    throw new Error(`${id}: run node scripts/fetch-sources.mjs --canton ${canton} first.`);
  });
  const sha256 = createHash('sha256').update(zip).digest('hex');
  if (lock[id]?.status !== 'ok' || lock[id].sha256 !== sha256) {
    throw new Error(
      `${id}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`,
    );
  }
  const { name, text } = unzipOne(zip);
  const parsed = parseTariffFile(text);
  const code = canton.toUpperCase();
  if (parsed.canton !== code) throw new Error(`${id}: canton ${parsed.canton}, not ${code}.`);
  if (parsed.validFrom !== `${year}-01-01`) {
    throw new Error(`${id}: valid from ${parsed.validFrom}, not 1 January ${year}.`);
  }
  return { id, name, sha256, parsed };
}

const missingCodes = (id, wanted, church, codes) => {
  const missing = wanted
    .flatMap((c) => church.map((k) => `${c}${k}`))
    .filter((c) => !codes.includes(c));
  if (missing.length) throw new Error(`${id}: tariffs missing: ${missing.join(', ')}.`);
};

const header = (canton, year, { id, name, sha256, parsed }) => ({
  canton: canton.toUpperCase(),
  taxYear: year,
  source: id,
  format: 'ch-na-is-recordformat-salaires',
  file: name,
  sha256,
  created: parsed.created,
  validFrom: parsed.validFrom,
  records: parsed.records,
  income: 'monthly, in centimes',
  rates: 'hundredths of a percent',
});

/** Geneva's tables, in compactTariff's form. */
async function genevaTables(year, lock) {
  const file = await officialFile('ge', year, lock);
  const { id, parsed } = file;
  const codes = Object.keys(parsed.tariffs).filter((c) => WANTED.test(c));
  const church = [...new Set(codes.map((c) => c[2]))].sort();
  missingCodes(id, EXPECTED, church, codes);
  const tariffs = {};
  for (const code of codes.sort()) tariffs[code] = compactTariff(code, parsed.tariffs[code]);
  return { ...header('ge', year, file), church, tariffs };
}

/** Another canton's tables, packed, and what the tests hold them against. */
async function cantonTables(canton, year, lock) {
  const file = await officialFile(canton, year, lock);
  const { id, parsed } = file;
  const wanted = new Set(CANTON_CODES);
  const codes = Object.keys(parsed.tariffs)
    .filter((c) => wanted.has(c.slice(0, 2)))
    .sort();
  const church = [...new Set(codes.map((c) => c[2]))].sort();
  missingCodes(id, CANTON_CODES, church, codes);
  const tables = Object.fromEntries(codes.map((c) => [c, parsed.tariffs[c]]));
  const packed = packTables(tables);

  // Every row of every table, decoded from the JSON as it will be stored, against the file.
  const back = unpackTables(JSON.parse(JSON.stringify(packed)));
  const digest = createHash('sha256');
  const all = [];
  for (const code of codes) {
    const decoded = tableRows(code, back.get(code));
    if (decoded.length !== tables[code].length) throw new Error(`${id} ${code}: rows lost.`);
    tables[code].forEach((r, i) => {
      if (rowLine(code, r) !== rowLine(code, decoded[i])) {
        throw new Error(`${id} ${code}: row ${i} differs once packed.`);
      }
      digest.update(rowLine(code, r));
      all.push(rowLine(code, r).trim());
    });
  }
  const stride = Math.floor(all.length / SAMPLE);
  const official = {
    source: id,
    zip: file.sha256,
    codes: codes.length,
    rows: all.length,
    digest: digest.digest('hex'),
    sample: all.filter((_, i) => i % stride === 0),
  };
  return { json: { ...header(canton, year, file), church, ...packed }, official };
}

const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));
let differs = false;

/** Writes a JSON file in the repo's format, or compares it with --check. */
async function put(out, data) {
  const json = await prettier.format(JSON.stringify(data), {
    ...(await prettier.resolveConfig(out)),
    parser: 'json',
  });
  if (check) {
    const current = await readFile(out, 'utf8').catch(() => '');
    if (current !== json) {
      differs = true;
      console.log(`DIFFERS ${path.relative(root, out)}`);
    } else console.log(`ok      ${path.relative(root, out)}`);
    return;
  }
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, json);
  console.log(`wrote   ${path.relative(root, out)} (${Math.round(json.length / 1024)} KB)`);
}

const dataFile = (canton, year) =>
  path.join(root, 'data', canton, String(year), 'source-tax', 'tariffs.json');

if (!cantonArg || cantonArg === 'ge') {
  for (const year of yearArg ? [yearArg] : YEARS) {
    await put(dataFile('ge', year), await genevaTables(year, lock));
  }
}
if (yearArg === undefined || yearArg === CANTON_YEAR) {
  const officialFileOut = path.join(
    root,
    'packages',
    'rules-ch',
    'test',
    'source-tax',
    `official-${CANTON_YEAR}.json`,
  );
  const known = JSON.parse(await readFile(officialFileOut, 'utf8').catch(() => '{}'));
  const cantons = CANTONS.filter((c) => !cantonArg || c === cantonArg);
  for (const canton of cantons) {
    const { json, official } = await cantonTables(canton, CANTON_YEAR, lock);
    await put(dataFile(canton, CANTON_YEAR), json);
    known[canton.toUpperCase()] = official;
  }
  if (cantons.length) {
    const sorted = Object.fromEntries(Object.entries(known).sort(([a], [b]) => (a < b ? -1 : 1)));
    await put(officialFileOut, sorted);
  }
}
process.exit(differs ? 1 : 0);

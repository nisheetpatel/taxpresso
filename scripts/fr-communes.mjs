#!/usr/bin/env node
// Turns Fribourg's official tables of communal and parish tax coefficients into
// packages/rules-fr/src/<year>/communes.ts: for each commune of the year its federal number (BFS),
// its name and district, its coefficient on the income and wealth tax in percent of the cantonal
// base tax (impôt cantonal de base; the same for income and wealth, LICo art. 3 al. 3 and art. 4
// al. 3), and the Roman Catholic and Evangelical Reformed parishes that cover it, each with its
// coefficients on income and on wealth. Percentages are stored in hundredths (74.3 -> 7430).
//
// Inputs, in docs/sources/fr/files, downloaded by scripts/fetch-sources.mjs (each sha256 must match
// docs/sources/lock.json) but for the 2026 report, saved by hand:
// - 2025: fr-2025-communal-coefficients-opendata.csv (open data export of dataset
//   18_03_coefficients for 2025: annee;commune;commune_id;district;coefficients;valeur;unite, five
//   rows per commune; the one read is "Impôt sur le revenu et la fortune, en % de l’impôt cantonal
//   de base", unit %), and the SCC's parish tables fr-2025-parish-coefficients-catholic.pdf and
//   fr-2025-parish-coefficients-reformed.pdf ("état au 1er août 2025": per commune, one row per
//   parish, the income and wealth coefficients of natural persons first). The PDFs carry no BFS
//   number: their communes are matched to the CSV's by name (a bilingual name such as
//   "Murten / Morat" matches either part), and every commune must be found in both. Their text is
//   read with unpdf (packages/intake's dependency).
// - 2026: fr-2026-communal-coefficients-scom.xlsx, the Service des communes' report "Coefficients et
//   taux d’impôts" for the communes and 2026 (its Excel export: one sheet, per district a title row,
//   then per commune A N° OFS, B Commune, C "Impôt sur le revenu et la fortune, en % de l'impôt
//   cantonal de base", then four other rates, of which G, the contribution immobilière in per mille of
//   the valeur fiscale, goes to src/2026/property-tax.ts), read without a dependency (the same ZIP and sheet
//   reading as scripts/be-communes.mjs). The canton builds this export anew on every request, so its
//   bytes, and their sha256, change each time, and its link only answers inside a browser session
//   that submitted the report's form: scripts/fetch-sources.mjs can't download it (its manifest
//   entry says "fetch": "manual" and how to get it by hand). Instead of the file's sha256, the script
//   checks a fingerprint of its content against docs/sources/lock.json ("content_sha256": the sha256
//   of the lines "<OFS>;<coefficient with two decimals>", sorted, joined with "\n").
//   With it, fr-2026-parish-coefficients-catholic-opendata.csv and
//   fr-2026-parish-coefficients-reformed-opendata.csv (open data exports for 2026, with commune_id),
//   which give the communes of 2026 with their parishes (Fétigny-Ménières appears in place of
//   Fétigny and Ménières, merged on 1 January 2026; Ulmiz, merged into Gurmels, is not listed any
//   more). Every commune of the parish tables must have a coefficient in the report, and every
//   commune of the report must be in the parish tables: the script fails otherwise, so no commune
//   reaches the engine without its coefficient.
//
// Usage:
//   node scripts/fr-communes.mjs              every year in YEARS
//   node scripts/fr-communes.mjs --check      fail if the data differs from the files
//
// Dev tool. It never runs inside the extension, and the extension never reads these files.

import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as prettier from 'prettier';

const YEARS = [2025, 2026];
const COMMUNAL_2025 = 'fr-2025-communal-coefficients-opendata';
const COMMUNAL_COEFFICIENT = 'Impôt sur le revenu et la fortune, en % de l’impôt cantonal de base';
const COMMUNAL_2026 = 'fr-2026-communal-coefficients-scom';
/** The report's own wording of the same coefficient (column C), with a straight apostrophe. */
const COMMUNAL_COEFFICIENT_SCOM =
  "Impôt sur le revenu et la fortune, en % de l'impôt cantonal de base";
/** The report's column G. */
const PROPERTY_TAX_SCOM = 'Contribution immobilière, en ‰ de la valeur fiscale';
const PARISH_PDF = {
  catholic: 'fr-2025-parish-coefficients-catholic',
  reformed: 'fr-2025-parish-coefficients-reformed',
};
const PARISH_CSV = {
  catholic: 'fr-2026-parish-coefficients-catholic-opendata',
  reformed: 'fr-2026-parish-coefficients-reformed-opendata',
};
const PARISH_COLUMN = { catholic: 'paroisse_catholique', reformed: 'paroisse_reformee' };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const filesDir = path.join(root, 'docs', 'sources', 'fr', 'files');

async function verified(id, ext, lock) {
  const file = path.join(filesDir, `${id}.${ext}`);
  const buf = await readFile(file).catch(() => {
    throw new Error(`${id}: run node scripts/fetch-sources.mjs --canton fr first.`);
  });
  const sha256 = createHash('sha256').update(buf).digest('hex');
  if (lock[id]?.status !== 'ok' || lock[id].sha256 !== sha256) {
    throw new Error(
      `${id}: the file differs from docs/sources/lock.json. Re-fetch, then re-check.`,
    );
  }
  return buf;
}

/**
 * A file the fetch script can't download and whose bytes change on every export (the 2026 SCom
 * report): read without the sha256 check; its content is checked against the lock's
 * "content_sha256" once read (contentFingerprint).
 */
async function savedByHand(id, ext, lock) {
  const file = path.join(filesDir, `${id}.${ext}`);
  const buf = await readFile(file).catch(() => {
    throw new Error(
      `${id}: not in docs/sources/fr/files. Save it by hand, as its entry in docs/sources/fr/manifest.json says.`,
    );
  });
  if (lock[id]?.status !== 'ok' || !/^[0-9a-f]{64}$/.test(lock[id].content_sha256 ?? '')) {
    throw new Error(`${id}: no content_sha256 in docs/sources/lock.json.`);
  }
  return buf;
}

/** Every entry of a ZIP archive (stored or deflated), by name (as in scripts/be-communes.mjs). */
function unzip(buf, id) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error(`${id}: not a ZIP file.`);
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error(`${id}: broken ZIP directory.`);
    const method = buf.readUInt16LE(p + 10);
    const compressed = buf.readUInt32LE(p + 20);
    const size = buf.readUInt32LE(p + 24);
    const nameLength = buf.readUInt16LE(p + 28);
    const offset = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLength);
    p += 46 + nameLength + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    if (buf.readUInt32LE(offset) !== 0x04034b50)
      throw new Error(`${id}: broken ZIP entry ${name}.`);
    const start = offset + 30 + buf.readUInt16LE(offset + 26) + buf.readUInt16LE(offset + 28);
    const raw = buf.subarray(start, start + compressed);
    const data = method === 8 ? inflateRawSync(raw) : method === 0 ? raw : undefined;
    if (!data || data.length !== size) throw new Error(`${id}: unreadable ZIP entry ${name}.`);
    files.set(name, data.toString('utf8'));
  }
  return files;
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

/** The workbook's only sheet as rows of { column letter: text }, shared strings resolved. */
function onlySheetRows(files, id) {
  const wb = files.get('xl/workbook.xml');
  const sheets = [...(wb ?? '').matchAll(/<sheet [^>]*r:id="(rId\d+)"/g)];
  if (sheets.length !== 1) throw new Error(`${id}: ${sheets.length} sheets, not one.`);
  const rid = sheets[0][1];
  const target = [...files.get('xl/_rels/workbook.xml.rels').matchAll(/<Relationship [^>]*>/g)]
    .map((m) => m[0])
    .find((r) => r.includes(`Id="${rid}"`))
    ?.match(/Target="([^"]+)"/)?.[1];
  const sheet = target && files.get(`xl/${target.replace(/^\/?xl\//, '')}`);
  if (!sheet) throw new Error(`${id}: no sheet data.`);
  const strings = [...files.get('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(
    (m) => decode([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')),
  );
  const rows = new Map();
  for (const row of sheet.matchAll(/<row [^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = {};
    for (const c of row[2].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = /<v>([\s\S]*?)<\/v>/.exec(c[3] ?? '')?.[1];
      if (v === undefined) continue;
      cells[c[1]] = (/t="s"/.test(c[2]) ? strings[Number(v)] : decode(v)).trim();
    }
    rows.set(Number(row[1]), cells);
  }
  return rows;
}

/**
 * The 2026 communal coefficients from the SCom report: Map BFS -> { name, district, rate }. The
 * title rows must say 2026 and the coefficient's column must be the income and wealth one.
 */
function communal2026(rows) {
  const id = COMMUNAL_2026;
  const sorted = [...rows.entries()].sort((a, b) => a[0] - b[0]);
  const titles = sorted.slice(0, 3).map(([, cells]) => cells.C);
  if (titles[0] !== 'Statistiques 2026' || titles[2] !== 'Coefficients et taux d’impôts')
    throw new Error(`${id}: title rows ${JSON.stringify(titles)}.`);
  const header = sorted.findIndex(([, cells]) => cells.C === COMMUNAL_COEFFICIENT_SCOM);
  if (header < 0) throw new Error(`${id}: no column "${COMMUNAL_COEFFICIENT_SCOM}".`);
  if (sorted[header][1].G !== PROPERTY_TAX_SCOM)
    throw new Error(`${id}: column G is ${JSON.stringify(sorted[header][1].G)}.`);
  const communes = new Map();
  let district;
  for (const [n, cells] of sorted.slice(header + 1)) {
    const where = `${id} row ${n}`;
    if (cells.A === undefined) {
      if (cells.B && cells.C === undefined) district = cells.B;
      else if (Object.keys(cells).length) throw new Error(`${where}: ${JSON.stringify(cells)}.`);
      continue;
    }
    const bfs = Number(cells.A);
    if (!Number.isInteger(bfs) || bfs < 2000 || bfs > 2400)
      throw new Error(`${where}: N° OFS ${cells.A}.`);
    if (!district) throw new Error(`${where}: a commune before any district.`);
    if (communes.has(bfs)) throw new Error(`${id}: commune ${bfs} twice.`);
    communes.set(bfs, {
      name: cells.B,
      district,
      rate: hundredths(String(cells.C ?? ''), `${where} (${cells.B})`),
      propertyTax: perMille(String(cells.G ?? ''), `${where} (${cells.B})`),
    });
  }
  if (communes.size < 100) throw new Error(`${id}: only ${communes.size} communes read.`);
  return communes;
}

/** sha256 of "<OFS>;<coefficient, two decimals>" per commune, sorted, joined with "\n". */
function contentFingerprint(communes) {
  const lines = [...communes.entries()]
    .map(([bfs, c]) => `${bfs};${(c.rate / 100).toFixed(2)}`)
    .sort();
  return createHash('sha256').update(lines.join('\n')).digest('hex');
}

/** A semicolon CSV with a header row (no quoted semicolons in these exports), BOM dropped. */
function csvRows(buf, id) {
  const lines = buf
    .toString('utf8')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(Boolean);
  const header = lines[0].split(';');
  return lines.slice(1).map((line, i) => {
    const cells = line.split(';');
    if (cells.length !== header.length)
      throw new Error(`${id} line ${i + 2}: ${cells.length} cells.`);
    return Object.fromEntries(header.map((h, k) => [h, cells[k]]));
  });
}

/** A percentage as printed ("74.3", "8.0") in hundredths, exactly. */
function hundredths(value, where) {
  const n = Number(value);
  const scaled = Math.round(n * 100);
  if (!/^\d+(\.\d+)?$/.test(value) || n <= 0 || n > 125 || Math.abs(n * 100 - scaled) > 1e-6) {
    throw new Error(`${where}: not a coefficient: ${JSON.stringify(value)}`);
  }
  return scaled;
}

/** A per mille as printed ("1.25"), at most 3 (LICo art. 13 al. 2), in hundredths. */
function perMille(value, where) {
  const scaled = Math.round(Number(value) * 100);
  if (!/^\d(\.\d{1,2})?$/.test(value) || scaled > 300)
    throw new Error(`${where}: not a contribution immobilière: ${JSON.stringify(value)}`);
  return scaled;
}

const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The 2025 communes and their coefficients, from the open data export. */
function communal2025(rows) {
  const id = COMMUNAL_2025;
  const communes = new Map();
  for (const [i, r] of rows.entries()) {
    if (r.annee !== '2025') throw new Error(`${id} line ${i + 2}: year ${r.annee}.`);
    if (r.coefficients !== COMMUNAL_COEFFICIENT) continue;
    if (r.unite !== '%') throw new Error(`${id} line ${i + 2}: unit ${r.unite}.`);
    const bfs = Number(r.commune_id);
    if (!Number.isInteger(bfs) || bfs < 2000 || bfs > 2400)
      throw new Error(`${id} line ${i + 2}: commune_id ${r.commune_id}.`);
    if (communes.has(bfs)) throw new Error(`${id}: commune ${bfs} twice.`);
    communes.set(bfs, {
      bfs,
      name: r.commune.trim(),
      district: r.district.trim(),
      rate: hundredths(r.valeur, `${id} line ${i + 2} (${r.commune})`),
      catholic: [],
      reformed: [],
    });
  }
  if (communes.size < 100) throw new Error(`${id}: only ${communes.size} communes read.`);
  return communes;
}

/** Each page's lines of text cells, top to bottom, cells left to right with their x. */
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
      row.cells.push({ x: it.transform[4], text: it.str.replace(/\s+/g, ' ').trim() });
    }
    rows.sort((a, b) => b.y - a.y);
    pages.push(rows.map((r) => r.cells.sort((a, b) => a.x - b.x)));
  }
  return pages;
}

const NUMBER = /^\d{1,3}\.\d$/;

/**
 * The parish rows of a PDF table: [{ commune, parish, income, wealth, page }]. A row has the
 * commune's name in the first column (or none, for a further parish of the commune above), the
 * parish in the second, then four coefficients: income and wealth of natural persons, profit and
 * capital of legal persons.
 */
function parishRows(pages, id) {
  const out = [];
  for (const [n, lines] of pages.entries()) {
    const header = lines.find((l) => l.some((c) => c.text === 'Commune / Gemeinde'));
    if (!header) throw new Error(`${id} p. ${n + 1}: no header row.`);
    const cx = header.find((c) => c.text === 'Commune / Gemeinde').x;
    const px = header.find((c) => c.text === 'Paroisse / Pfarrei')?.x;
    if (px === undefined) throw new Error(`${id} p. ${n + 1}: no parish column.`);
    let commune = out.at(-1)?.commune;
    for (const cells of lines) {
      const numbers = cells.filter((c) => NUMBER.test(c.text));
      if (numbers.length === 0) continue;
      if (numbers.length !== 4) throw new Error(`${id} p. ${n + 1}: row ${JSON.stringify(cells)}.`);
      const name = cells.find((c) => Math.abs(c.x - cx) < 5 && !NUMBER.test(c.text));
      const parish = cells.find((c) => Math.abs(c.x - px) < 5 && !NUMBER.test(c.text));
      if (!parish) throw new Error(`${id} p. ${n + 1}: no parish in ${JSON.stringify(cells)}.`);
      if (name) commune = name.text;
      if (!commune) throw new Error(`${id} p. ${n + 1}: a parish before any commune.`);
      const where = `${id} p. ${n + 1} (${commune}, ${parish.text})`;
      out.push({
        commune,
        parish: parish.text,
        income: hundredths(numbers[0].text, where),
        wealth: hundredths(numbers[1].text, where),
        page: n + 1,
      });
    }
  }
  return out;
}

/** The commune of the CSV a PDF name stands for: the same name, or one part of "French / German". */
function matchCommune(communes, pdfName, where) {
  const parts = [pdfName, ...pdfName.split(' / ')].map(fold);
  const found = [...communes.values()].filter((c) => parts.includes(fold(c.name)));
  if (found.length !== 1) throw new Error(`${where}: ${found.length} communes named ${pdfName}.`);
  return found[0];
}

function addParish(list, parish, where) {
  if (list.some((p) => fold(p.name) === fold(parish.name)))
    throw new Error(`${where}: parish ${parish.name} twice.`);
  list.push(parish);
}

async function year2025(lock, pdfjs) {
  const communes = communal2025(csvRows(await verified(COMMUNAL_2025, 'csv', lock), COMMUNAL_2025));
  const pages = {};
  for (const [confession, id] of Object.entries(PARISH_PDF)) {
    const rows = parishRows(await pdfLines(pdfjs, await verified(id, 'pdf', lock)), id);
    pages[confession] = [...new Set(rows.map((r) => r.page))];
    for (const r of rows) {
      const where = `${id} p. ${r.page}`;
      const commune = matchCommune(communes, r.commune, where);
      addParish(commune[confession], { name: r.parish, income: r.income, wealth: r.wealth }, where);
    }
  }
  for (const c of communes.values()) {
    for (const confession of Object.keys(PARISH_PDF)) {
      if (!c[confession].length) throw new Error(`${c.name}: no ${confession} parish in 2025.`);
    }
  }
  const list = [...communes.values()].sort((a, b) => a.bfs - b.bfs);
  const source =
    `${COMMUNAL_2025} (coefficient "Impôt sur le revenu et la fortune, en % de l’impôt cantonal de base"); ` +
    `${PARISH_PDF.catholic} p. ${pages.catholic.join(', ')}; ${PARISH_PDF.reformed} p. ${pages.reformed.join(', ')}; ` +
    'fr-na-law-lico art. 3 al. 3, art. 4 al. 1 and 3 (p. 2)';
  return { list, source };
}

async function year2026(lock) {
  const id2026 = COMMUNAL_2026;
  const report = communal2026(
    onlySheetRows(unzip(await savedByHand(id2026, 'xlsx', lock), id2026), id2026),
  );
  const fingerprint = contentFingerprint(report);
  if (fingerprint !== lock[id2026].content_sha256) {
    throw new Error(
      `${id2026}: its content differs from docs/sources/lock.json (content_sha256 ${fingerprint}). Check what changed before re-locking.`,
    );
  }
  const communes = new Map();
  for (const [confession, id] of Object.entries(PARISH_CSV)) {
    const seen = new Set();
    for (const [i, r] of csvRows(await verified(id, 'csv', lock), id).entries()) {
      const where = `${id} line ${i + 2}`;
      if (r.annee !== '2026') throw new Error(`${where}: year ${r.annee}.`);
      const bfs = Number(r.commune_id);
      if (!Number.isInteger(bfs) || bfs < 2000 || bfs > 2400)
        throw new Error(`${where}: commune_id ${r.commune_id}.`);
      seen.add(bfs);
      let commune = communes.get(bfs);
      if (!commune) {
        if (confession !== 'catholic')
          throw new Error(`${where}: commune ${bfs} not in ${PARISH_CSV.catholic}.`);
        const coefficient = report.get(bfs);
        if (!coefficient)
          throw new Error(
            `${where}: commune ${bfs} (${r.commune}) has no coefficient in ${id2026}.`,
          );
        commune = {
          bfs,
          name: r.commune.trim(),
          district: r.district.trim(),
          rate: coefficient.rate,
          catholic: [],
          reformed: [],
        };
        communes.set(bfs, commune);
      }
      if (commune.name !== r.commune.trim() || commune.district !== r.district.trim())
        throw new Error(`${where}: ${r.commune} (${r.district}) differs from ${commune.name}.`);
      addParish(
        commune[confession],
        {
          name: r[PARISH_COLUMN[confession]].trim(),
          income: hundredths(r.coefficient_impot_revenu, where),
          wealth: hundredths(r.coefficient_impot_fortune, where),
        },
        where,
      );
    }
    if (seen.size !== communes.size)
      throw new Error(`${id}: ${seen.size} communes, not ${communes.size}.`);
  }
  if (communes.size < 100) throw new Error(`2026: only ${communes.size} communes read.`);
  for (const [bfs, c] of report) {
    const commune = communes.get(bfs);
    if (!commune)
      throw new Error(`${id2026}: commune ${bfs} (${c.name}) is not in ${PARISH_CSV.catholic}.`);
    if (fold(commune.name) !== fold(c.name) || fold(commune.district) !== fold(c.district))
      throw new Error(
        `${id2026}: ${c.name} (${c.district}) differs from ${commune.name} (${commune.district}).`,
      );
  }
  const list = [...communes.values()].sort((a, b) => a.bfs - b.bfs);
  const source =
    `${id2026} (sheet Worksheet, column C "${COMMUNAL_COEFFICIENT_SCOM}", by N° OFS in column A); ` +
    `${PARISH_CSV.catholic} (columns commune_id, commune, district, paroisse_catholique, coefficient_impot_revenu, coefficient_impot_fortune); ` +
    `${PARISH_CSV.reformed} (the same, paroisse_reformee); fr-na-law-lico art. 3 al. 3, art. 4 al. 1 and 3 (p. 2)`;
  const propertyTax = Object.fromEntries(list.map((c) => [c.bfs, report.get(c.bfs).propertyTax]));
  return { list, source, propertyTax };
}

function propertySource(year, propertyTax) {
  return (
    `// The contribution immobilière of Fribourg's ${Object.keys(propertyTax).length} communes for tax year ${year}, by BFS number, in\n` +
    `// hundredths of a per mille of the valeur fiscale (1.25 -> 125). Generated by\n` +
    `// scripts/fr-communes.mjs; do not edit, re-run the script.\n` +
    `import type { Cited } from '@taxpresso/rules-ch';\n\n` +
    `export const PROPERTY_TAX_${year}: Cited<Readonly<Record<string, number>>> = {\n` +
    `  source: ${JSON.stringify(`${COMMUNAL_2026} (sheet Worksheet, column G "${PROPERTY_TAX_SCOM}", by N° OFS in column A)`)},\n` +
    `  value: ${JSON.stringify(propertyTax)},\n};\n`
  );
}

function source(year, { list, source: cited }) {
  return (
    `// Fribourg's communes for tax year ${year}: the federal number (BFS), the name and district, the\n` +
    `// communal coefficient on the income and wealth tax in hundredths of a percent of the cantonal\n` +
    `// base tax (74.3 % -> 7430), and the Roman Catholic and Evangelical Reformed parishes with their\n` +
    `// coefficients on income and on wealth.\n` +
    `// Generated by scripts/fr-communes.mjs; do not edit, re-run the script.\n` +
    `import type { Cited } from '@taxpresso/rules-ch';\n` +
    `import type { FrCommune } from '../communes.js';\n\n` +
    `export const COMMUNES_${year}: Cited<readonly FrCommune[]> = {\n` +
    `  source: ${JSON.stringify(cited)},\n` +
    `  value: ${JSON.stringify(list)},\n};\n`
  );
}

const require = createRequire(path.join(root, 'packages', 'intake', 'package.json'));
const { getResolvedPDFJS } = await import(pathToFileURL(require.resolve('unpdf')).href);
const pdfjs = await getResolvedPDFJS();
const lock = JSON.parse(await readFile(path.join(root, 'docs', 'sources', 'lock.json'), 'utf8'));
let differs = false;
async function emit(year, name, text, what) {
  const out = path.join(root, 'packages', 'rules-fr', 'src', String(year), name);
  const ts = await prettier.format(text, {
    ...(await prettier.resolveConfig(out)),
    parser: 'typescript',
  });
  if (!check) {
    await writeFile(out, ts);
    console.log(`${path.relative(root, out)}: ${what}.`);
  } else if ((await readFile(out, 'utf8').catch(() => '')) !== ts) {
    differs = true;
    console.error(`${path.relative(root, out)} differs from the official tables.`);
  } else {
    console.log(`${path.relative(root, out)}: same as the official tables (${what}).`);
  }
}
for (const year of YEARS) {
  const data = year === 2025 ? await year2025(lock, pdfjs) : await year2026(lock);
  const parishes = data.list.reduce((s, c) => s + c.catholic.length + c.reformed.length, 0);
  const what = `${data.list.length} communes, ${parishes} parish rows`;
  await emit(year, 'communes.ts', source(year, data), what);
  if (data.propertyTax) {
    const n = Object.keys(data.propertyTax).length;
    await emit(year, 'property-tax.ts', propertySource(year, data.propertyTax), `${n} communes`);
  }
}
if (differs) process.exit(1);

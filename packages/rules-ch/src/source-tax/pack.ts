// The compact form of a canton's source-tax tariffs (docs/sources/<c>/files, the ESTV record format
// that ./ascii.ts reads), for the cantons other than Geneva: decoding gives back every row of the
// official file exactly, its income, its step, its minimum tax and its rate. It takes what
// compactTariff refuses: tables that start at a monthly income of 1 franc, a minimum tax (field 10)
// and rates that go down between two rows.
//
// Rows are stored as runs of the same step; rates as the difference with the row before, all tables
// one after the other (zigzag varints, deflated, base64). scripts/source-tax-tables.mjs packs, and
// compares every row with the file; ./tables.ts unpacks. node:zlib is why nothing here is exported
// from the package's index: the website bundles the engine for the browser. Every surprise throws.
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import type { TariffRow } from './ascii.js';

/** [monthly income of the first row, step, number of rows], in centimes. */
export type Band = [number, number, number];

export interface PackedTables {
  /** The minimum tax of every row, in centimes (record format, field 10); 0 where there is none. */
  minimum: number;
  /** Tables whose rows start at the same incomes, by code; the order of the codes is the packing's. */
  rows: { codes: string[]; bands: Band[] }[];
  /** The rates of every table, in the order of `rows`: differences, zigzag varints, deflated. */
  rates: string;
}

export interface TariffTable {
  /** Monthly income where each row starts, in centimes, and the row's rate (hundredths of a percent). */
  from: number[];
  step: number[];
  rates: number[];
  /** Where the table ends: incomes from there on aren't covered. */
  top: number;
  minimum: number;
}

function bandsOf(code: string, rows: readonly TariffRow[]): Band[] {
  const bands: Band[] = [];
  rows.forEach((r, i) => {
    const before = rows[i - 1];
    if (before && before.from + before.step !== r.from) {
      throw new Error(`${code}: gap or overlap before row ${i}`);
    }
    if (r.step <= 0) throw new Error(`${code}: row ${i} has no step`);
    const band = bands.at(-1);
    if (band && band[1] === r.step) band[2]++;
    else bands.push([r.from, r.step, 1]);
  });
  return bands;
}

function encode(values: readonly number[]): string {
  const bytes: number[] = [];
  for (const v of values) {
    let z = v < 0 ? -v * 2 - 1 : v * 2;
    while (z > 127) {
      bytes.push((z & 127) | 128);
      z >>>= 7;
    }
    bytes.push(z);
  }
  return deflateRawSync(Uint8Array.from(bytes), { level: 9 }).toString('base64');
}

function decode(packed: string): number[] {
  const bytes = inflateRawSync(Buffer.from(packed, 'base64'));
  const out: number[] = [];
  let z = 0;
  let shift = 0;
  for (const b of bytes) {
    z |= (b & 127) << shift;
    if (b & 128) {
      shift += 7;
      continue;
    }
    out.push(z & 1 ? -(z + 1) / 2 : z / 2);
    z = 0;
    shift = 0;
  }
  return out;
}

/** Packs the tables of one file, given by code. */
export function packTables(tariffs: Readonly<Record<string, readonly TariffRow[]>>): PackedTables {
  const groups = new Map<string, { codes: string[]; bands: Band[] }>();
  let minimum: number | undefined;
  for (const code of Object.keys(tariffs).sort()) {
    const rows = tariffs[code]!;
    if (rows.length < 2) throw new Error(`${code}: not a progressive tariff`);
    for (const r of rows) {
      if (r.children !== Number(code[1]))
        throw new Error(`${code}: a row for ${r.children} children`);
      minimum ??= r.minimum;
      if (r.minimum !== minimum) throw new Error(`${code}: more than one minimum tax in the file`);
    }
    const bands = bandsOf(code, rows);
    const key = JSON.stringify(bands);
    const group = groups.get(key);
    if (group) group.codes.push(code);
    else groups.set(key, { codes: [code], bands });
  }
  const rows = [...groups.values()];
  const differences = rows.flatMap((g) =>
    g.codes.flatMap((code) =>
      tariffs[code]!.map((r, i, all) => r.rateBp - (all[i - 1]?.rateBp ?? 0)),
    ),
  );
  return { minimum: minimum ?? 0, rows, rates: encode(differences) };
}

/** Every table of a packed file, by code. */
export function unpackTables(packed: PackedTables): Map<string, TariffTable> {
  const differences = decode(packed.rates);
  const tables = new Map<string, TariffTable>();
  let at = 0;
  for (const { codes, bands } of packed.rows) {
    const from: number[] = [];
    const step: number[] = [];
    for (const [start, width, count] of bands) {
      for (let k = 0; k < count; k++) {
        from.push(start + k * width);
        step.push(width);
      }
    }
    for (const code of codes) {
      let rate = 0;
      const rates = from.map(() => (rate += differences[at++] ?? NaN));
      if (rates.some((r) => !(r >= 0))) throw new Error(`${code}: rates missing`);
      tables.set(code, {
        from,
        step,
        rates,
        top: from.at(-1)! + step.at(-1)!,
        minimum: packed.minimum,
      });
    }
  }
  if (at !== differences.length) throw new Error('More rates than rows.');
  return tables;
}

/** The rows of a table as the official file has them. */
export function tableRows(code: string, t: TariffTable): TariffRow[] {
  return t.from.map((from, i) => ({
    from,
    step: t.step[i]!,
    children: Number(code[1]),
    minimum: t.minimum,
    rateBp: t.rates[i]!,
  }));
}

/** One line per row, for the digest that ties the packed tables to the official file. */
export const rowLine = (code: string, r: TariffRow) =>
  `${code} ${r.from} ${r.step} ${r.children} ${r.minimum} ${r.rateBp}\n`;

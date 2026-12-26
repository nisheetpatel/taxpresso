// The packed tables against the official files. The files are not in git: the generator compared
// every row (scripts/source-tax-tables.mjs) and recorded each file's digest over all its rows and a
// sample of them (official-2026.json), which every decoded row is held against here.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SOURCE_TAX_CODES, SUPPORTED_CANTONS } from '../../src/index.js';
import { rowLine, tableRows } from '../../src/source-tax/pack.js';
import {
  CantonTariffError,
  cantonSourceTax,
  cantonTables,
  TARIFF_DATA,
} from '../../src/source-tax/tables.js';
import type { TableCanton } from '../../src/source-tax/tables.js';
import official from './official-2026.json';

const lock = JSON.parse(
  readFileSync(new URL('../../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string; sha256: string }>;
const CANTONS = Object.keys(TARIFF_DATA) as TableCanton[];

describe('the official source-tax tables of the cantons', () => {
  it('are there for every canton but Geneva, which has its own, and Ticino, which is held back', () => {
    const others = SUPPORTED_CANTONS.filter((c) => c !== 'GE');
    expect(Object.keys(official).sort()).toEqual([...others].sort());
    expect([...CANTONS].sort()).toEqual(others.filter((c) => c !== 'TI').sort());
    expect(() => cantonSourceTax('TI', 'A0N', 600_000)).toThrow(/TI: no tables/);
  });

  it.each(CANTONS)('%s: decode to every row of the official file', (canton) => {
    const known = official[canton];
    const data = TARIFF_DATA[canton];
    expect(data.source).toBe(known.source);
    expect(lock[data.source]).toMatchObject({ status: 'ok', sha256: data.sha256 });
    expect(data.sha256).toBe(known.zip);
    const tables = cantonTables(canton);
    const codes = [...tables.keys()].sort();
    expect(codes).toEqual(SOURCE_TAX_CODES.filter((c) => data.church.includes(c[2]!)).sort());
    const digest = createHash('sha256');
    const lines: string[] = [];
    for (const code of codes) {
      for (const r of tableRows(code, tables.get(code)!)) {
        digest.update(rowLine(code, r));
        lines.push(rowLine(code, r).trim());
      }
    }
    expect(lines).toHaveLength(known.rows);
    expect(digest.digest('hex')).toBe(known.digest);
    const all = new Set(lines);
    expect(known.sample.filter((s) => !all.has(s))).toEqual([]);
    expect(known.sample.length).toBeGreaterThanOrEqual(40);
  });
});

describe('the tax the tables give', () => {
  it('takes the row the monthly pay falls in, for a month and for a year of the same pay', () => {
    // Zurich A0N: the row that starts at CHF 5,001.00 a month.
    const table = cantonTables('ZH').get('A0N')!;
    const i = table.from.indexOf(500_100);
    const rate = table.rates[i]!;
    expect(cantonSourceTax('ZH', 'A0N', 500_100, 30)).toEqual({
      tariff: 'A0N',
      rateBp: rate,
      taxCentimes: Math.round((500_100 * rate) / 10_000),
      minimum: false,
    });
    expect(cantonSourceTax('ZH', 'A0N', 12 * 500_100).rateBp).toBe(rate);
    // An amount between two printed rows (5,050.50) belongs to the row below it.
    expect(cantonSourceTax('ZH', 'A0N', 505_050, 30).rateBp).toBe(rate);
    expect(cantonSourceTax('ZH', 'A0N', 505_100, 30).rateBp).toBe(table.rates[i + 1]!);
    // A part year: the rate of the pay per month, on the pay of those days.
    expect(cantonSourceTax('ZH', 'A0N', 5 * 500_100, 150)).toMatchObject({
      rateBp: rate,
      taxCentimes: Math.round((5 * 500_100 * rate) / 10_000),
    });
  });

  it('takes the minimum tax where the canton has one, for each month', () => {
    // Lucerne prints CHF 13 a month in every row, St. Gallen CHF 5, Aargau CHF 2.
    expect(TARIFF_DATA.LU.minimum).toBe(1300);
    expect(TARIFF_DATA.SG.minimum).toBe(500);
    expect(TARIFF_DATA.AG.minimum).toBe(200);
    expect(cantonSourceTax('LU', 'A0N', 50_000, 30)).toMatchObject({
      taxCentimes: 1300,
      minimum: true,
    });
    expect(cantonSourceTax('LU', 'A0N', 600_000)).toMatchObject({ taxCentimes: 15_600 });
    expect(cantonSourceTax('LU', 'A0N', 0)).toMatchObject({ taxCentimes: 0, minimum: false });
  });

  it('takes a tariff without its church letter only where both letters give the same tax', () => {
    // Fribourg's tariffs hold church tax for everyone: the official file has the same rates twice.
    for (const code of ['A0', 'B2', 'C1', 'H1']) {
      const t = cantonSourceTax('FR', code, 8_400_000);
      expect(t).toMatchObject({ tariff: code, minimum: false });
      for (const letter of ['N', 'Y']) {
        const { taxCentimes } = cantonSourceTax('FR', `${code}${letter}`, 8_400_000);
        expect(taxCentimes, code).toBe(t.taxCentimes);
      }
    }
    // Jura's too, and its file has the one letter only, Y (LI art. 120 al. 2).
    expect(TARIFF_DATA.JU.church).toEqual(['Y']);
    expect(cantonSourceTax('JU', 'A0', 6 * 12 * 100_000)).toMatchObject({
      tariff: 'A0',
      taxCentimes: cantonSourceTax('JU', 'A0Y', 6 * 12 * 100_000).taxCentimes,
    });
    expect(() => cantonSourceTax('ZH', 'A0', 8_400_000)).toThrow(CantonTariffError);
    expect(() => cantonSourceTax('VD', 'A0', 8_400_000)).toThrow(CantonTariffError);
  });

  it('refuses an amount above the table and a tariff that is not in it', () => {
    expect(() => cantonSourceTax('ZH', 'A0N', 20_000_000_00)).toThrow(CantonTariffError);
    expect(() => cantonSourceTax('VD', 'A0Y', 600_000)).toThrow(/no A0Y table/);
    expect(() => cantonSourceTax('ZH', 'A0N', 1.5)).toThrow(/whole number/);
  });
});

import { describe, expect, it } from 'vitest';
import type { TariffRow } from '../../src/source-tax/ascii.js';
import { packTables, tableRows, unpackTables } from '../../src/source-tax/pack.js';

const row = (from: number, step: number, rateBp: number, minimum = 0, children = 0): TariffRow => ({
  from,
  step,
  children,
  minimum,
  rateBp,
});

// The shapes of the official files: a first row at 1 franc, rows of 50 francs, wider ones at the
// top, a rate that goes down (Lucerne, St. Gallen), a last row of 1 franc (Zurich).
const A0 = [
  row(100, 80_000, 25, 1300),
  row(80_100, 5_000, 24, 1300),
  row(85_100, 5_000, 23, 1300),
  row(90_100, 5_000, 623, 1300),
  row(95_100, 500_000, 3127, 1300),
  row(595_100, 100, 3127, 1300),
];
const B2 = A0.map((r) => ({ ...r, children: 2, rateBp: Math.max(0, r.rateBp - 20) }));

describe('packing the source-tax tariffs', () => {
  it('gives back every row, with its step, its minimum and rates that go down', () => {
    const tables = unpackTables(packTables({ B2Y: B2, A0N: A0 }));
    expect([...tables.keys()].sort()).toEqual(['A0N', 'B2Y']);
    expect(tableRows('A0N', tables.get('A0N')!)).toEqual(A0);
    expect(tableRows('B2Y', tables.get('B2Y')!)).toEqual(B2);
    expect(tables.get('A0N')!.top).toBe(595_200);
  });

  it('stores the incomes once for tables that share them', () => {
    const packed = packTables({ A0N: A0, B2Y: B2, C0N: A0.slice(0, 4) });
    expect(packed.rows.map((r) => r.codes)).toEqual([['A0N', 'B2Y'], ['C0N']]);
    expect(packed.minimum).toBe(1300);
  });

  it('refuses a gap, an overlap, two minimums and rows for other children', () => {
    expect(() => packTables({ A0N: [A0[0]!, A0[2]!] })).toThrow(/gap or overlap/);
    expect(() => packTables({ A0N: [A0[0]!, { ...A0[1]!, from: 80_000 }] })).toThrow(/overlap/);
    expect(() => packTables({ A0N: [A0[0]!, { ...A0[1]!, minimum: 0 }] })).toThrow(/minimum/);
    expect(() => packTables({ A1N: A0 })).toThrow(/children/);
  });

  it('refuses a table cut short', () => {
    const packed = packTables({ A0N: A0 });
    const longer = { ...packed, rows: [{ codes: ['A0N', 'A1N'], bands: packed.rows[0]!.bands }] };
    expect(() => unpackTables(longer)).toThrow(/rates missing/);
    const shorter = { ...packed, rows: [{ codes: ['A0N'], bands: [[100, 80_000, 1]] as never }] };
    expect(() => unpackTables(shorter)).toThrow(/More rates/);
  });
});

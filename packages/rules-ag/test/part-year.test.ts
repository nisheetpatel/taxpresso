// A year of arrival from abroad or of departure abroad in Aargau (src/part-year.ts): taxes worked out
// by hand from the law and the official rate tables, with the rounding of the tables' own example of
// a rate taken from another income. Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type AargauCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });

describe('arriving alone on 1 May 2026, Aarau', () => {
  const input = (wealth: number): HouseholdInput<AargauCantonal> => ({
    taxYear: 2026,
    commune: 'aarau',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(60_000), socialContributions: amt(3_840), pensionFund: amt(3_000) },
        ],
        pillar3a: amt(7_258),
      },
    ],
    movable: [{ owner: 'p1', value: amt(wealth), income: amt(500) }],
    cantonal: { church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-05-01' },
  });

  it('taxes the 240 days at the rate of the year, by hand', () => {
    // The period: net 53,160 + 500; 3 % = 1,595 (between 1,333 and 2,667); 3a 7,258; insurance
    // 3,800 x 240 / 360 = 2,533: 42,274.
    // The year: 79,740 + 500 - 2,392 - 7,258 - 3,800 = 66,790.
    // ag-2025-tariff-einkommenssteuer: Tarif A on 66,700 is 3,815, 5.7196 % (both rounded down, p. 2);
    // 42,200 x 5.7196 % = 2,413.67: 2,413.
    // Wealth 300,000 - 130,000 = 170,000: 107,000 x 0.7 + 63,000 x 1.0 per mille = 137.90, x 240 /
    // 360 = 91.93. 2,504.93 x 103 % = 2,580.10; x 96 % = 2,404.70 (to 10 centimes).
    const r = rules.computeReturn(input(300_000));
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.taxableIncome.amount).toBe(chf(42_274));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(66_790));
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(2_413));
    expect(x.simpleWealth.amount).toBe(chf(91.93));
    expect(x.cantonal.amount).toBe(chf(2_580.1));
    expect(x.communal.amount).toBe(chf(2_404.7));
    // Federal, as in Zurich's test: 624.80.
    expect(r.ifd!.tax.amount).toBe(chf(624.8));
    expect(r.total).toBe(chf(2_580.1 + 2_404.7 + 624.8));
  });

  it('computes nothing where the maximum burden (§ 56) may apply', () => {
    const r = rules.computeReturn(input(30_000_000));
    expect(r).toMatchObject({ icc: null, ifd: null, total: null });
    expect(r.unsupported[0]!.en).toMatch(/legal maximum/);
  });

  it('a year from 1 January is a full year', () => {
    const whole = input(300_000);
    delete whole.period;
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});

describe('a couple with a child, leaving on 30 June 2026', () => {
  const input = (first: number): HouseholdInput<AargauCantonal> => ({
    taxYear: 2026,
    commune: 'aarau',
    civilStatus: 'married',
    children: [{ custody: 'full', livesWithYou: true, under14: true }],
    people: [
      { id: 'p1', employments: [{ gross: amt(first) }] },
      { id: 'p2', employments: [{ gross: amt(7_200) }] },
    ],
    cantonal: { childBands: ['under14'] },
    period: { kind: 'departure', date: '2026-06-30' },
  });

  it('halves the yearly amounts, and takes Tarif B', () => {
    const r = rules.computeReturn(input(21_600));
    const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
    // 28,800 less the flat work costs 2 x 1,000, the insurance 3,800, both earning 300, the child
    // 9,300 / 2 = 4,650: 18,050. The year: 57,600 - 4,000 - 7,600 - 600 - 9,300 = 36,100.
    expect(amount('14')).toBe(chf(-3_800));
    expect(amount('16')).toBe(chf(-300));
    expect(amount('19.1')).toBe(chf(-4_650));
    expect(r.icc!.taxableIncome.amount).toBe(chf(18_050));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(36_100));
    // Tarif B on 36,100: 632, 1.7506 %; 18,000 x 1.7506 % = 315.10: 315.
    expect(r.icc!.taxes.simpleIncome.amount).toBe(chf(315));
  });

  it('gives the low-income deduction of the year, in proportion', () => {
    // The year: 43,200 - 4,000 - 7,600 - 600 - 9,300 = 21,700: 3,000 (§ 42 Abs. 1bis lit. c), 1,500
    // here. The period on its own (10,850) would have given 12,000.
    const r = rules.computeReturn(input(14_400));
    expect(r.icc!.items.find((i) => i.code === '24')?.amount).toBe(chf(-1_500));
    expect(r.icc!.taxableIncome.amount).toBe(chf(9_350));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(18_700));
  });
});

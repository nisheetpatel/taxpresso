// A year of arrival from abroad or of departure abroad in Solothurn (src/part-year.ts): taxes worked
// out by hand from the law (StG § 43 Abs. 2, § 74 Abs. 3 and 4, § 77 Abs. 3; VVStG §§ 37 to 40).
// Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type SolothurnCantonal, type SoTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const compute = (input: HouseholdInput<SolothurnCantonal>): SoTaxResult =>
  rules.computeReturn(input) as SoTaxResult;

describe('arriving alone on 1 May 2026, Olten', () => {
  const input = (premiums?: number): HouseholdInput<SolothurnCantonal> => ({
    taxYear: 2026,
    commune: 2581,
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
    ...(premiums ? { household: { healthPremiums: amt(premiums) } } : {}),
    movable: [{ owner: 'p1', value: amt(300_000), income: amt(500) }],
    cantonal: { church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-05-01' },
  });

  it('taxes the 240 days at the rate of the year, by hand', () => {
    // The period: net 53,160 + 500; 3 % = 1,595 (between 1,333 and 2,667); 3a 7,258; premiums 4,000,
    // at most 2,600 x 240 / 360 = 1,733: 43,074.
    // The year: 79,740 + 500 - 2,392 - 7,258 - 2,600 = 67,990: 3,661.50 + 12,290 x 10.5 % = 4,951.95,
    // 7.2833505 % of it; 43,074 x 7.2833505 % = 3,137.23.
    // Wealth 300,000 - 60,000 = 240,000: 37.50 + 50 + 62.50 + 90 = 240, x 240 / 360 = 160.
    // 3,297.23 x 104 % = 3,429.12, x 108 % = 3,561.01, each to 5 centimes; the personal tax in full.
    const r = compute(input(4_000));
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.taxableIncome.amount).toBe(chf(43_074));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(67_990));
    const x = r.icc!.taxes;
    expect(x.simpleIncome.amount).toBe(chf(3_137.23));
    expect(x.simpleWealth.amount).toBe(chf(160));
    expect(x.cantonal.amount).toBe(chf(3_429.1));
    expect(x.communal.amount).toBe(chf(3_561));
    expect(x.personal.amount).toBe(chf(80));
    expect(r.total).toBe(chf(3_429.1 + 3_561 + 80) + r.ifd!.tax.amount);
    // Without premiums, the federal tax of Zurich's and Aargau's tests: 624.80.
    expect(compute(input()).ifd!.tax.amount).toBe(chf(624.8));
  });

  it('says that the law doesn’t spell out the yearly maximums for part of a year', () => {
    const said = compute(input(4_000)).unverifiedRules.map((t) => t.en);
    expect(said.join(' ')).toMatch(/limits|maximum/i);
  });

  it('a year from 1 January is a full year', () => {
    const { period: _, ...whole } = input(4_000);
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });
});

describe('a couple with a child, leaving on 30 June 2026', () => {
  it('halves the yearly amounts, at the rate of the year’s income divided by 1.9', () => {
    const r = compute({
      taxYear: 2026,
      commune: 2581,
      civilStatus: 'married',
      children: [{ custody: 'full', livesWithYou: true, under14: true }],
      people: [
        { id: 'p1', employments: [{ gross: amt(21_600) }] },
        { id: 'p2', employments: [{ gross: amt(7_200) }] },
      ],
      cantonal: { childAges: ['under14'], church: { p1: 'none', p2: 'none', children: ['none'] } },
      period: { kind: 'departure', date: '2026-06-30' },
    });
    const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
    // 28,800 less the flat work costs 2 x 1,000, both earning 500, the child 9,300 / 2 = 4,650:
    // 21,650. The year: 57,600 - 4,000 - 1,000 - 9,300 = 43,300.
    expect(amount('zweitverdienst')).toBe(chf(-500));
    expect(amount('kinderabzug')).toBe(chf(-4_650));
    expect(r.icc!.taxableIncome.amount).toBe(chf(21_650));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(43_300));
    // 43,300 / 1.9 = 22,789.47: 389.50 + 2,189.47 x 6.5 % = 531.82, 2.3336028 %; x 21,650 = 505.23
    // (505.225).
    expect(Math.abs(r.icc!.taxes.simpleIncome.amount - chf(505.225))).toBeLessThanOrEqual(1);
  });
});

it('gives the pensioner’s deduction of the year, in proportion (§ 43 Abs. 2)', () => {
  // 13,500 in half a year is 27,000 in a year: 3,000 (30,000 - 27,000), 1,500 here. The period on its
  // own would have given the most, 5,200.
  const r = compute({
    taxYear: 2026,
    commune: 2581,
    civilStatus: 'single',
    people: [{ id: 'p1', pensionAvs: amt(13_500) }],
    cantonal: { church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-07-01' },
  });
  expect(r.icc!.items.find((i) => i.code === 'rentnerabzug')?.amount).toBe(chf(-1_500));
  expect(r.icc!.taxableIncome.amount).toBe(chf(12_000));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(24_000));
});

// Self-employment, the simple case, in Solothurn (src/business.ts): a business worked out by hand
// from the law, a couple with a profit and with a loss, and what is refused. Synthetic people only.
import {
  BUSINESS_OUTSIDE,
  BUSINESS_SAID,
  type HouseholdInput,
  type TaxResult,
} from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type SolothurnCantonal, type SoTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Person = HouseholdInput['people'][number];
type Business = NonNullable<Person['business']>;

const accounts: Business = {
  turnover: amt(140_000),
  costsGoods: amt(12_000),
  costsOther: amt(30_000),
  depreciation: amt(4_000),
  interest: amt(1_000),
  avsYear: amt(8_000),
  avsEarlier: amt(600),
  currentAssets: amt(30_000),
  fixedAssets: amt(12_000),
  liabilities: amt(9_000),
};
const household = (
  person: Partial<Person>,
  more: Partial<HouseholdInput<SolothurnCantonal>> = {},
): HouseholdInput<SolothurnCantonal> => ({
  taxYear: 2026,
  commune: 2546,
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: { church: { p1: 'none' } },
  ...more,
});
const compute = (input: HouseholdInput<SolothurnCantonal>): SoTaxResult =>
  rules.computeReturn(input) as SoTaxResult;
const lines = (r: TaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Grenchen, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400. Losses not deducted yet: 5,000 for the canton, 4,000 for the federal tax. Pillar 3a
  // without a pension fund: 20 % of 84,400 = 16,880, of the 20,000 paid.
  // Canton: 84,400 + 200 - 16,880 - 2,600 of premiums - 5,000 = 60,120.
  // Federal: 84,400 + 200 - 16,880 - 1,800 - 4,000 = 61,920.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, less 60,000 = 13,000: 9.75.
  const r = compute(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines and the taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      'selbstaendig p1': 84_400,
      'wertschriften household': 200,
      'saeule3a p1': -16_880,
      'versicherung household': -2_600,
      'verluste household': -5_000,
    });
    expect(lines(r, 'ifd')).toMatchObject({
      'selbstaendig p1': 84_400,
      'saeule3a p1': -16_880,
      'versicherung household': -1_800,
      'verluste household': -4_000,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(60_120));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 3,661.50 + 4,420 x 10.5 % = 4,125.60.
    expect(r.icc?.taxes.simpleIncome.amount).toBe(chf(4_125.6));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.amount])).toEqual([
      ['wertschriften-vermoegen', chf(40_000)],
      ['geschaeftsvermoegen', chf(33_000)],
      ['freibetrag', chf(-60_000)],
    ]);
    expect(r.icc?.taxes.simpleWealth.amount).toBe(chf(9.75));
  });

  it('cites the law, and says what differs between the two taxes', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('selbstaendig')).toMatch(/so-2026-law-steuergesetz § 23/);
    expect(cited('verluste')).toMatch(/§ 37 Abs\. 1/);
    expect(cited('saeule3a')).toMatch(/§ 41 Abs\. 1 Bst\. i/);
    expect(r.assumptions).toContainEqual(BUSINESS_SAID.lossesDiffer);
  });
});

describe('a couple, one with a salary and one with a business', () => {
  const couple = (business: Business) =>
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
          { id: 'p2', business, pillar3a: amt(1_000) },
        ],
        children: [{ custody: 'full', livesWithYou: true, under14: true, childcare: amt(5_000) }],
        cantonal: { childAges: ['under14'] },
      },
    );

  it('a profit: 3a up to a fifth of it, and the deduction for two earners', () => {
    // 60,000 less 47,000 and 8,600: 4,400, its 3a 880. The canton takes 1,000 off the lower income
    // (§ 41 Abs. 1 Bst. c), the federal tax the 3,520 that are left.
    const profit = compute(couple({ ...accounts, turnover: amt(60_000) }));
    expect(profit.unsupported).toEqual([]);
    expect(lines(profit)).toMatchObject({
      'selbstaendig p2': 4_400,
      'saeule3a p2': -880,
      'zweitverdienst household': -1_000,
      'kinderbetreuung household': -5_000,
    });
    expect(lines(profit, 'ifd')).toMatchObject({
      'selbstaendig p2': 4_400,
      'saeule3a p2': -880,
      'zweitverdienst household': -3_520,
      'kinderbetreuung household': -5_000,
    });
  });

  it('a loss comes off the other’s salary; no 3a, nothing for two earners', () => {
    const loss = compute(couple({ ...accounts, turnover: amt(37_000) }));
    for (const tax of ['icc', 'ifd'] as const) {
      expect(lines(loss, tax)).toMatchObject({
        'selbstaendig p2': -18_600,
        'kinderbetreuung household': -5_000,
      });
      expect(lines(loss, tax)['saeule3a p2']).toBeUndefined();
      expect(lines(loss, tax)['zweitverdienst household']).toBeUndefined();
    }
  });
});

it('the family allowances the fund paid count as income of their own', () => {
  const r = compute(household({ business: { ...accounts, familyAllowances: amt(2_760) } }));
  expect(lines(r)['familienzulagen p1']).toBe(2_760);
  expect(lines(r, 'ifd')['familienzulagen p1']).toBe(2_760);
});

it('refuses what is outside the simple case', () => {
  const r = compute(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

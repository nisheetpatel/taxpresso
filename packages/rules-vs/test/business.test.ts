// Self-employment, the simple case, in Valais (src/business.ts): a business worked out by hand from the
// form, the guide and the law, a couple with a loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ValaisCantonal, type VsTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<ValaisCantonal>> = {},
): HouseholdInput<ValaisCantonal> => ({
  taxYear: 2026,
  commune: 6136,
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  ...more,
});
const lines = (r: VsTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Martigny, 2026', () => {
  // 100: 140,000 less costs 47,000 = 93,000. 120: the own contributions, 8,600. 110: losses not
  // deducted yet, 5,000 for the canton, 4,000 for the federal tax. Keeping the securities: 40.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880, of the 20,000 paid.
  // Canton: 93,000 - 8,600 - 5,000 + 200 - 40 - 16,880 - 3,800 = 58,880.
  // Federal: 93,000 - 8,600 - 4,000 + 200 - 40 - 16,880 - 1,800 = 61,880.
  // Wealth: 40,000 + 42,000 - 9,000 - 45,000 = 28,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '100 p1': 93_000,
      '110 p1': -5_000,
      '120 p1': -8_600,
      '1210 household': 200,
      '1800 household': -40,
      '2210 p1': -16_880,
      '2560 household': -3_800,
    });
    expect(lines(r, 'ifd')).toEqual({
      '100 p1': 93_000,
      '110 p1': -4_000,
      '120 p1': -8_600,
      '1210 household': 200,
      '1800 household': -40,
      '2210 p1': -16_880,
      '2560 household': -1_800,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(58_880));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_880));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.amount / 100])).toEqual([
      ['3020', 42_000],
      ['3200', 40_000],
      ['3600', -9_000],
      ['3900', -45_000],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(28_000));
  });

  it('cites the form and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('100')).toMatch(/vs-2025-form-personnes-physiques p\. 2/);
    expect(cited('110')).toMatch(/art\. 27/);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
    expect(r.assumptions).toContainEqual(BUSINESS_SAID.lossesDiffer);
  });
});

describe('a couple, one with a salary and one with a business', () => {
  const couple = (business: Business) =>
    rules.computeReturn(
      household(
        {},
        {
          civilStatus: 'married',
          people: [
            { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
            { id: 'p2', business, pillar3a: amt(1_000) },
          ],
          children: [{ custody: 'full', childcare: amt(5_000) }],
          cantonal: { children: [{ band: 'under6', under14: true }] },
        },
      ),
    );

  it('a small profit is all the second income deduction can take', () => {
    // 60,000 less 47,000 and 8,600: 4,400.
    const r = couple({ ...accounts, turnover: amt(60_000) });
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toMatchObject({
      '100a p2': 13_000,
      '120a p2': -8_600,
      '2220 p2': -880,
      '2520 household': -4_400,
      '2512 household': -5_000,
    });
  });

  it('a loss comes off the other’s salary; nothing for two earners', () => {
    const r = couple({ ...accounts, turnover: amt(37_000) });
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(lines(r, tax)['100a p2']).toBe(-10_000);
      expect(lines(r, tax)['2220 p2']).toBeUndefined();
      expect(lines(r, tax)['2520 household']).toBeUndefined();
    }
  });
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['220 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['220 p1']).toBe(2_760);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

// Self-employment, the simple case, in Vaud (src/business.ts): a business worked out by hand from
// the guides and the law (no worked example with a business is in the Vaud documents), a couple with a loss,
// and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type VaudCantonal, type VdTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<VaudCantonal>> = {},
): HouseholdInput<VaudCantonal> => ({
  taxYear: 2026,
  commune: 'Lausanne',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: { rent: amt(0) },
  ...more,
});
const lines = (r: VdTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Lausanne, 2026', () => {
  // Revenue 140,000 less charges 47,000 and the own contributions 8,600, a cost of the business:
  // 84,400 on 180. Losses not deducted yet, on 186: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880 of the 20,000 paid.
  // 650: 84,400 - 5,000 + 200 - 16,880 - 4,800 = 57,920. Federal: 84,400 - 4,000 + 200 - 16,880
  // - 1,800 = 61,920. Wealth: 40,000 + 42,000 - 9,000 = 73,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '180 p1': 84_400,
      '186 p1': -5_000,
      '300 household': -4_800,
      '310 p1': -16_880,
      '410 household': 200,
    });
    expect(lines(r, 'ifd')).toEqual({
      '180 p1': 84_400,
      '186 p1': -4_000,
      '300 household': -1_800,
      '310 p1': -16_880,
      '410 household': 200,
    });
    expect(r.icc?.netIncome.amount).toBe(chf(57_920));
    expect(r.icc?.taxableIncome.amount).toBe(chf(57_900));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 612 at 58,000, then 39 x 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['410', 'household', chf(40_000)],
      ['465', 'household', chf(42_000)],
      ['615', 'household', chf(-9_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(73_000));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('180')).toMatch(/vd-2025-guide-independants p\. 19/);
    expect(cited('186')).toMatch(/art\. 35/);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
  });
});

it('a couple, one with a salary and one with a business', () => {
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
        cantonal: { rent: amt(0) },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Code 235: 1,700 from the lower income, 3,520.
  // Federal: that income itself, under the minimum of the deduction.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '180 p2': 4_400,
    '235 household': -1_700,
    '310 p2': -880,
    '670 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '235 household': -3_520,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '180 p2': -18_600,
      '670 household': -5_000,
    });
    expect(lines(loss, tax)['310 p2']).toBeUndefined();
    expect(lines(loss, tax)['235 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['195 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['195 p1']).toBe(2_760);
});

it('beside a job, the business is a side activity', () => {
  const r = rules.computeReturn(
    household({
      employments: [{ gross: amt(70_000), pensionFund: amt(4_000) }],
      business: { turnover: amt(9_000), costsOther: amt(2_000) },
      pillar3a: amt(7_258),
    }),
  );
  expect(lines(r)).toMatchObject({ '100 p1': 66_000, '185 p1': 7_000, '310 p1': -7_258 });
  expect(lines(r)['180 p1']).toBeUndefined();
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

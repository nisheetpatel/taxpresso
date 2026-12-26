// Self-employment, the simple case, in St. Gallen (src/business.ts): a business worked out by hand from
// the guide, the law and the Steuerbuch's page on pillar 3a (the losses before its 20 %), a couple with a
// loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, SG_BUSINESS, type StGallenCantonal, type SgTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<StGallenCantonal>> = {},
): HouseholdInput<StGallenCantonal> => ({
  taxYear: 2026,
  commune: 'St. Gallen',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: {},
  ...more,
});
const lines = (r: SgTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in St. Gallen, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400 on 112. Losses not deducted yet, on 222: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of what the losses leave (Steuerbuch 45 Nr. 9, 6.3):
  // 79,400 = 15,880 for the canton, 80,400 = 16,080 for the federal tax, of the 20,000 paid.
  // Canton: 84,400 + 200 - 15,880 - 3,400 - 5,000 = 60,320.
  // Federal: 84,400 + 200 - 16,080 - 1,800 - 4,000 = 62,720.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, under the 75,000 that are free.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '112 p1': 84_400,
      '146 household': 200,
      '208 p1': -15_880,
      '600 household': -3_400,
      '222 household': -5_000,
    });
    expect(lines(r, 'ifd')).toEqual({
      '112 p1': 84_400,
      '146 household': 200,
      '208 p1': -16_080,
      '600 household': -1_800,
      '222 household': -4_000,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(60_320));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(62_720));
    // 612 at 58,000, then 47 x 2.97 = 139.59: 751.59, 751.55 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(751.55));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['300', 'household', chf(40_000)],
      ['316', 'household', chf(42_000)],
      ['506', 'household', chf(-9_000)],
      ['330', 'household', chf(-75_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(0));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('112')).toMatch(/sg-2025-guide-wegleitung p\. 15/);
    expect(cited('222')).toMatch(/Art\. 42/);
    expect(cited('208')).toMatch(/sg-na-deductions-saeule-3a p\. 8/);
    // Its Steuerbuch settles the pillar 3a after earlier losses: nothing to ask there.
    expect(r.unverifiedRules).not.toContainEqual(BUSINESS_SAID.losses3a);
    expect(r.unverifiedRules).toContainEqual(SG_BUSINESS.lossesOpen);
    // One column for both taxes: the canton's losses are typed, and the difference is said.
    expect(r.assumptions).toContainEqual(BUSINESS_SAID.lossesDiffer);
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
        cantonal: { children: [{ stage: 'preschool', minor: true }] },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Line 226: the canton's fixed 500 (Art. 45
  // Abs. 2); the federal tax takes the lower income after the 3a, 3,520, under its minimum.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '114 p2': 4_400,
    '210 p2': -880,
    '226 household': -500,
    '258 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '226 household': -3_520,
    '258 household': -5_000,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '114 p2': -18_600,
      '258 household': -5_000,
    });
    expect(lines(loss, tax)['210 p2']).toBeUndefined();
    expect(lines(loss, tax)['226 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['142 household']).toBe(2_760);
  expect(lines(r, 'ifd')['142 household']).toBe(2_760);
});

it('a loss of the year: no pillar 3a at all (Steuerbuch 45 Nr. 9, p. 9)', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, turnover: amt(37_000) }, pillar3a: amt(5_000) }),
  );
  expect(lines(r)['112 p1']).toBe(-18_600);
  expect(lines(r)['208 p1'] ?? 0).toBe(0);
  expect(lines(r, 'ifd')['208 p1'] ?? 0).toBe(0);
});

it('earlier losses above the year’s result leave no room for pillar 3a', () => {
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(90_000), federal: amt(90_000) } },
      pillar3a: amt(5_000),
    }),
  );
  expect(lines(r)['208 p1'] ?? 0).toBe(0);
  expect(r.notCounted.map((x) => x.en).join(' ')).toMatch(/losses of earlier years take up/);
});

it('a profit of 140,000 gives a pillar 3a of 28,000 (the Steuerbuch’s own example, p. 9)', () => {
  const r = rules.computeReturn(
    household({ business: { turnover: amt(140_000) }, pillar3a: amt(30_000) }),
  );
  expect(lines(r)['208 p1']).toBe(-28_000);
  expect(lines(r, 'ifd')['208 p1']).toBe(-28_000);
});

it('a business beside a job has the same line, and a couple’s businesses share the wealth lines', () => {
  const two = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          {
            id: 'p1',
            employments: [{ gross: amt(70_000) }],
            business: { turnover: amt(9_000), currentAssets: amt(3_000), liabilities: amt(1_000) },
          },
          { id: 'p2', business: { ...accounts, currentAssets: amt(2_000) } },
        ],
        household: { debts: amt(20_000) },
      },
    ),
  );
  expect(lines(two)).toMatchObject({ '100 p1': 70_000, '112 p1': 9_000, '114 p2': 84_400 });
  expect(two.icc!.wealth.items.map((i) => [i.code, i.person, i.amount / 100])).toEqual([
    ['300', 'household', 40_000],
    ['316', 'household', 17_000],
    ['504', 'household', -20_000],
    ['506', 'household', -10_000],
    ['332', 'household', -150_000],
  ]);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

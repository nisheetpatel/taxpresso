// Self-employment, the simple case, in Zug (src/business.ts): a business worked out by hand from
// the guide, the simple statement and the law (no worked example with a business is in the Zug documents),
// a couple with a loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ZugCantonal, type ZgTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<ZugCantonal>> = {},
): HouseholdInput<ZugCantonal> => ({
  taxYear: 2026,
  commune: 'Zug',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: {},
  ...more,
});
const lines = (r: ZgTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Zug, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400 on 115. Losses not deducted yet, on 258: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880 of the 20,000 paid.
  // Canton: 84,400 + 200 - 16,880 - 4,600 - 5,000 - 12,000 = 46,120.
  // Federal: 84,400 - 4,000 + 200 - 16,880 - 1,800 = 61,920.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, under the 204,000 that are free.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '115 p1': 84_400,
      '160 household': 200,
      '220 p1': -16_880,
      '230 household': -4_600,
      '258 household': -5_000,
      '402 household': -12_000,
    });
    expect(lines(r, 'ifd')).toEqual({
      '115 p1': 84_400,
      '160 household': 200,
      '220 p1': -16_880,
      '230 household': -1_800,
      '258 household': -4_000,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(46_120));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 612 at 58,000, then 39 x 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['600', 'household', chf(40_000)],
      ['620', 'p1', chf(42_000)],
      ['642', 'p1', chf(-9_000)],
      ['672', 'household', chf(-204_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(0));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('115')).toMatch(/zg-2025-guide-wegleitung p\. 21/);
    expect(cited('258')).toMatch(/§ 28/);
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
        cantonal: { children: [{ under15: true, minor: true }] },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Line 260: 3,520, the lower income after the
  // 3a, under the maximum of 4,600; the federal one 3,520 too, under its minimum.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '116 p2': 4_400,
    '221 p2': -880,
    '260 household': -3_520,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '260 household': -3_520,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '116 p2': -18_600,
    });
    expect(lines(loss, tax)['221 p2']).toBeUndefined();
    expect(lines(loss, tax)['260 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['155 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['155 p1']).toBe(2_760);
});

it('earlier losses lower the income of line 260, for the canton only (Verordnung § 15)', () => {
  // 60,000 - 47,000 - 8,600 = 4,400 less the losses 1,400: 3,000 for the canton, 4,400 federal.
  const r = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
          {
            id: 'p2',
            business: {
              ...accounts,
              turnover: amt(60_000),
              priorLosses: { cantonal: amt(1_400), federal: amt(1_400) },
            },
          },
        ],
      },
    ),
  );
  expect(lines(r)['260 household']).toBe(-3_000);
  expect(lines(r, 'ifd')['260 household']).toBe(-4_400);
  expect(r.icc!.items.find((i) => i.code === '260')!.sources.join(' ')).toMatch(/§ 15/);
});

it('paid childcare counts in a year of loss: a business is work', () => {
  const r = rules.computeReturn(
    household(
      { business: { ...accounts, turnover: amt(37_000) } },
      {
        children: [{ custody: 'full', livesWithYou: true, under14: true, childcare: amt(14_000) }],
        cantonal: { children: [{ under15: true, minor: true }] },
      },
    ),
  );
  expect(lines(r)).toMatchObject({ '115 p1': -18_600, '253 household': -14_000 });
  expect(lines(r, 'ifd')).toMatchObject({ '115 p1': -18_600, '253 household': -14_000 });
});

it('a business beside a job has the same line, and both spouses’ businesses have their own', () => {
  const two = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', employments: [{ gross: amt(70_000) }], business: { turnover: amt(9_000) } },
          { id: 'p2', business: { ...accounts, currentAssets: amt(2_000) } },
        ],
      },
    ),
  );
  expect(lines(two)).toMatchObject({ '100 p1': 70_000, '115 p1': 9_000, '116 p2': 84_400 });
  expect(two.icc!.wealth.items.map((i) => [i.code, i.person, i.amount / 100])).toEqual([
    ['600', 'household', 40_000],
    ['621', 'p2', 14_000],
    ['643', 'p2', -9_000],
    ['671', 'household', -408_000],
  ]);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

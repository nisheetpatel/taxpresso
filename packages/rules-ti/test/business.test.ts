// Self-employment, the simple case, in Ticino (src/business.ts): a business worked out by hand from
// the instructions and the law, a couple with a loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { NOTE, TI_BUSINESS, rules, type TicinoCantonal, type TiTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<TicinoCantonal>> = {},
): HouseholdInput<TicinoCantonal> => ({
  taxYear: 2026,
  commune: 'BELLINZONA',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: {},
  ...more,
});
const lines = (r: TiTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Ticino, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400 on 2.1. Losses not deducted yet, in the box beside line 2: 5,000 for the canton, 4,000
  // for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880, of the 20,000 paid.
  // Canton: 84,400 - 5,000 + 200 - 16,880 - 4,800 = 57,920.
  // Federal: 84,400 - 4,000 + 200 - 16,880 - 1,800 = 61,920.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '2 household': -5_000,
      '2.1 p1': 84_400,
      '4.1 household': 200,
      '11.1 p1': -16_880,
      '12 household': -4_800,
    });
    expect(lines(r, 'ifd')).toEqual({
      '2 household': -4_000,
      '2.1 p1': 84_400,
      '4.1 household': 200,
      '11.1 p1': -16_880,
      '12 household': -1_800,
    });
    expect(r.icc?.grossIncome.amount).toBe(chf(79_600));
    expect(r.icc?.taxableIncome.amount).toBe(chf(57_920));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['29.1', 'household', chf(40_000)],
      ['31.2', 'household', chf(42_000)],
      ['33.2', 'household', chf(-9_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(73_000));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('2.1')).toMatch(/ti-2025-guide-istruzioni-pf-pdf p\. 14/);
    expect(cited('2')).toMatch(/art\. 30/);
    expect(cited('11.1')).toMatch(/ti-2025-guide-istruzioni-pf-pdf p\. 25/);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
    expect(r.unverifiedRules).toContainEqual(TI_BUSINESS.lossesOpen);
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
        cantonal: { workRate: { p1: 100 }, childrenMinor: [true] },
      },
    );
  // 60,000 less 47,000 and 8,600: 4,400. The deduction for two earners is at most the lower income:
  // 4,400 for the canton; federal: 4,400 less its 3a of 880.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '2.1 p2': 4_400,
    '11.2 p2': -880,
    '15.5 household': -4_400,
    '20 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '2.1 p2': 4_400,
    '11.2 p2': -880,
    '15.5 household': -3_520,
    '20 household': -5_000,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '2.1 p2': -18_600,
      '20 household': -5_000,
    });
    expect(lines(loss, tax)['11.2 p2']).toBeUndefined();
    expect(lines(loss, tax)['15.5 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['6.3 household']).toBe(2_760);
  expect(lines(r, 'ifd')['6.3 household']).toBe(2_760);
});

it('a couple’s earlier losses: no deduction for two earners is guessed', () => {
  // The deduction is at most the lower income, before or after the losses of earlier years: the
  // documents don't say. Where it matters, nothing is computed.
  const couple = (turnover: number) =>
    rules.computeReturn(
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
                turnover: amt(turnover),
                priorLosses: { cantonal: amt(1_000), federal: amt(1_000) },
              },
            },
          ],
          cantonal: { workRate: { p1: 100 } },
        },
      ),
    );
  expect(couple(60_000).unsupported).toEqual([NOTE.twoEarnerConflict]);
  expect(couple(70_000).unsupported).toEqual([]);
  expect(lines(couple(70_000))['15.5 household']).toBe(-8_100);
});

it('a business beside a job goes on 2.2, and a couple’s businesses share the wealth lines', () => {
  const two = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          {
            id: 'p1',
            employments: [{ gross: amt(70_000) }],
            business: {
              turnover: amt(9_000),
              currentAssets: amt(3_000),
              liabilities: amt(1_000),
              familyAllowances: amt(2_400),
            },
          },
          { id: 'p2', business: { ...accounts, currentAssets: amt(2_000) } },
        ],
        household: { debts: amt(20_000), otherIncome: amt(500) },
        cantonal: { workRate: { p1: 100 } },
      },
    ),
  );
  expect(two.unsupported).toEqual([]);
  expect(lines(two)).toMatchObject({
    '1.1 p1': 70_000,
    '2.2 p1': 9_000,
    '2.1 p2': 84_400,
    '6.3 household': 2_900,
    '15.5 household': -8_100,
  });
  expect(two.icc!.wealth.items.map((i) => [i.code, i.person, i.amount / 100])).toEqual([
    ['29.1', 'household', 40_000],
    ['31.2', 'household', 17_000],
    ['33.1', 'household', -20_000],
    ['33.2', 'household', -10_000],
    ['35.1', 'household', -60_000],
  ]);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

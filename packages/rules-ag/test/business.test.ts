// Self-employment, the simple case, in Aargau (src/business.ts): a business worked out by hand from
// the guide and the tax law, a couple with a loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { AG_BUSINESS, NOTE, rules, type AargauCantonal, type AgTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<AargauCantonal>> = {},
): HouseholdInput<AargauCantonal> => ({
  taxYear: 2026,
  commune: 'Baden',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: {},
  ...more,
});
const lines = (r: AgTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Aargau, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400 on 2.1. Losses not deducted yet, on 15.6: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880, of the 20,000 paid.
  // Canton, with its flat 3,800 for insurance: 84,400 + 200 - 16,880 - 3,800 - 5,000 = 58,920.
  // Federal: 84,400 + 200 - 16,880 - 1,800 - 4,000 = 61,920.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, under the 130,000 that are free.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '2.1 p1': 84_400,
      '4 household': 200,
      '13.2 p1': -16_880,
      '14 household': -3_800,
      '15.6 household': -5_000,
    });
    expect(lines(r, 'ifd')).toEqual({
      '2.1 p1': 84_400,
      '4 household': 200,
      '13.2 p1': -16_880,
      '14 household': -1_800,
      '15.6 household': -4_000,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(58_920));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['20.1', 'household', chf(40_000)],
      ['22.2', 'household', chf(42_000)],
      ['34', 'household', chf(-9_000)],
      ['steuerfrei', 'household', chf(-130_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(0));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('2.1')).toMatch(/ag-2025-guide-wegleitung p\. 14/);
    expect(cited('15.6')).toMatch(/§ 38/);
    expect(cited('13.2')).toMatch(/ag-2025-guide-wegleitung p\. 26/);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
    expect(r.unverifiedRules).toContainEqual(AG_BUSINESS.lossesOpen);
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
        cantonal: { childBands: ['under14'] },
      },
    );
  // 60,000 less 47,000 and 8,600: 4,400, less its 3a of 880: 3,520 left to the second earner. The
  // canton takes its fixed 600, the federal tax the 3,520.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '2.1 p2': 4_400,
    '13.2 p2': -880,
    '16 household': -600,
    '15.0 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '2.1 p2': 4_400,
    '13.2 p2': -880,
    '16 household': -3_520,
    '15.0 household': -5_000,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '2.1 p2': -18_600,
      '15.0 household': -5_000,
    });
    expect(lines(loss, tax)['13.2 p2']).toBeUndefined();
    expect(lines(loss, tax)['16 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['2.3 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['2.3 p1']).toBe(2_760);
});

it('a couple’s businesses share the wealth lines, their debts with the private ones', () => {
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
  expect(two.unsupported).toEqual([]);
  // Beside a job too: the guide has one line for a business.
  expect(lines(two)).toMatchObject({ '1.1 p1': 70_000, '2.1 p1': 9_000, '2.1 p2': 84_400 });
  expect(two.icc!.wealth.items.map((i) => [i.code, i.person, i.amount / 100])).toEqual([
    ['20.1', 'household', 40_000],
    ['22.2', 'household', 17_000],
    ['34', 'household', -30_000],
    ['steuerfrei', 'household', -260_000],
  ]);
});

describe('what the losses of earlier years leave open', () => {
  const losses = (francs: number) => ({ cantonal: amt(francs), federal: amt(francs) });

  it('says it when they could change the deduction for two earners', () => {
    const couple = (prior: number) =>
      rules.computeReturn(
        household(
          {},
          {
            civilStatus: 'married',
            people: [
              { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
              {
                id: 'p2',
                business: { ...accounts, turnover: amt(60_000), priorLosses: losses(prior) },
              },
            ],
          },
        ),
      );
    // 4,400 for the year: 600 either way after losses of 1,000, nothing left after 4,400.
    expect(couple(1_000).unverifiedRules).not.toContainEqual(NOTE.twoEarnerLosses);
    expect(couple(4_400).unverifiedRules).toContainEqual(NOTE.twoEarnerLosses);
    expect(lines(couple(4_400))['16 household']).toBe(-600);
  });

  it('gives the maximum burden (§ 56) as a lower bound', () => {
    // A wealth whose tax is above 70 % of the income: the cut rests on the net income, and the law
    // doesn't say whether these losses come back into it, as pension fund buy-ins do.
    const rich = (prior: number) =>
      rules.computeReturn(
        household(
          { business: { ...accounts, ...(prior ? { priorLosses: losses(prior) } : {}) } },
          {
            movable: [{ owner: 'p1', value: amt(9_000_000), income: amt(0) }],
            cantonal: { church: { p1: 'none' } },
          },
        ),
      );
    expect(rich(80_000).icc!.taxes.maxBurden).toBeDefined();
    expect(rich(80_000).floor).toEqual([NOTE.maxBurdenLosses]);
    expect(rich(80_000).complete).toBe(false);
    expect(rich(0).floor).toBeUndefined();
  });
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

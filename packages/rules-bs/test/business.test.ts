// Self-employment, the simple case, in Basel-Stadt (src/business.ts): a business worked out by hand from
// the guide and the law (no worked example with a business is in the Basel-Stadt documents), a couple with a
// loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type BaselCantonal, type BsTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<BaselCantonal>> = {},
): HouseholdInput<BaselCantonal> => ({
  taxYear: 2026,
  commune: 'Basel',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: { church: false, referenceAge: { p1: false } },
  ...more,
});
const lines = (r: BsTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Basel, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, which come off in the accounts:
  // 84,400 on 150. Losses not deducted yet, on 650: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880 of the 20,000 paid.
  // 709: 84,400 + 200 - 16,880 - 4,200 - 5,000 = 58,520, less 19,500 (767) = 39,020.
  // Federal: 84,400 - 4,000 + 200 - 16,880 - 1,800 = 61,920.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, under the 75,000 allowance.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '150 p1': 84_400,
      '369 household': 200,
      '620 p1': -16_880,
      '631 household': -4_200,
      '650 household': -5_000,
      '767 household': -19_500,
    });
    expect(lines(r, 'ifd')).toEqual({
      '150 p1': 84_400,
      '369 household': 200,
      '620 p1': -16_880,
      '631 household': -1_800,
      '650 household': -4_000,
    });
    expect(r.icc?.netIncome.amount).toBe(chf(58_520));
    expect(r.icc?.taxableIncome.amount).toBe(chf(39_020));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 612 at 58,000, then 39 x 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['800', 'household', chf(40_000)],
      ['840', 'household', chf(42_000)],
      ['872', 'household', chf(-9_000)],
      ['891', 'household', chf(-75_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(0));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('150')).toMatch(/bs-2026-guide-wegleitung-b p\. 20/);
    expect(cited('650')).toMatch(/§ 30/);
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
        cantonal: { church: false, referenceAge: { p1: false, p2: false }, workRate: { p1: 100 } },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Line 660: 1,100, the lower income (3,520) covers
  // it. Federal: that income itself, under the minimum of the deduction.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '155 p2': 4_400,
    '625 p2': -880,
    '660 household': -1_100,
    '670 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '660 household': -3_520,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '155 p2': -18_600,
      '670 household': -5_000,
    });
    expect(lines(loss, tax)['625 p2']).toBeUndefined();
    expect(lines(loss, tax)['660 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['280 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['280 p1']).toBe(2_760);
});

it('beside a job, the business is a side activity; a couple’s losses share one line', () => {
  const own = { turnover: amt(9_000), costsOther: amt(2_000) };
  const r = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          {
            id: 'p1',
            employments: [{ gross: amt(70_000), pensionFund: amt(4_000) }],
            business: { ...own, priorLosses: { cantonal: amt(1_000), federal: amt(1_000) } },
          },
          { id: 'p2', business: { ...own, priorLosses: { cantonal: amt(500), federal: amt(0) } } },
        ],
        cantonal: { church: false, referenceAge: { p1: false, p2: false }, workRate: { p1: 100 } },
      },
    ),
  );
  expect(lines(r)).toMatchObject({
    '100 p1': 66_000,
    '160 p1': 7_000,
    '155 p2': 7_000,
    '650 household': -1_500,
  });
  expect(lines(r, 'ifd')['650 household']).toBe(-1_000);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

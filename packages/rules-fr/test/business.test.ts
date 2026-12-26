// Self-employment, the simple case, in Fribourg (src/business.ts): a business worked out by hand from
// the guide, the instructions of annex 05 and the law (no worked example with a business is in the Fribourg
// documents), a couple with a loss, and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { FR_BUSINESS, rules, type FribourgCantonal, type FrTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<FribourgCantonal>> = {},
): HouseholdInput<FribourgCantonal> => ({
  taxYear: 2026,
  commune: 'Fribourg',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: {},
  ...more,
});
const lines = (r: FrTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Fribourg, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400. Losses not deducted yet come off before 1.210: 5,000 for the canton, 79,400 on the
  // return; 4,000 for the federal tax, 80,400. Pillar 3a without a pension fund: 20 % of what the
  // return shows (guide p. 25): 15,880 for the canton, 16,080 for the federal tax, of 20,000 paid.
  // Canton: 79,400 + 200 - 15,880 - 4,810 (the flat health amount) = 58,910, in hundreds 58,900.
  // Federal: 80,400 + 200 - 16,080 - 1,800 = 62,720.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, less 55,000 = 18,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '1.210 p1': 79_400,
      '3.210 household': 200,
      '4.110 household': -4_810,
      '4.130 p1': -15_880,
    });
    expect(lines(r, 'ifd')).toEqual({
      '1.210 p1': 80_400,
      '3.210 household': 200,
      '4.110 household': -1_800,
      '4.130 p1': -16_080,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(58_900));
    expect(r.ifd?.grossIncome.amount).toBe(chf(80_600));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(62_720));
    // 612 at 58,000, then 47 x 2.97 = 139.59: 751.59, 751.55 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(751.55));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['3.210', 'household', chf(40_000)],
      ['3.570', 'household', chf(42_000)],
      ['4.220', 'household', chf(-9_000)],
      ['7.110', 'household', chf(-55_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(18_000));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('1.210')).toMatch(/fr-na-guide-annexe-05-independants p\. 2/);
    expect(cited('4.130')).toMatch(/fr-2025-guide-instructions-generales p\. 25 \(code 4\.130\)/);
    // The losses and the pillar 3a: its own note, not the shared one.
    expect(r.unverifiedRules).not.toContainEqual(BUSINESS_SAID.losses3a);
    expect(r.unverifiedRules).toContainEqual(FR_BUSINESS.lossesOpen);
    // The return has one amount, the canton's.
    expect(r.assumptions).toContainEqual(BUSINESS_SAID.lossesDiffer);
    // Each tax's own 3a limit, after its own losses.
    expect(r.limits.filter((l) => l.code === '4.130').map((l) => [l.tax, l.limit])).toEqual([
      ['icc', chf(15_880)],
      ['ifd', chf(16_080)],
    ]);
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
        cantonal: { children: [{ age: 'child', under14: true }] },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Code 2.510: the canton's 500; the federal tax
  // takes the lower income after the 3a, 3,520, under its minimum.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '1.210 p2': 4_400,
    '2.510 household': -500,
    '4.130 p2': -880,
    '4.380 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({
    '2.510 household': -3_520,
    '4.380 household': -5_000,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '1.210 p2': -18_600,
      '4.380 household': -5_000,
    });
    expect(lines(loss, tax)['2.510 household']).toBeUndefined();
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['1.130 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['1.130 p1']).toBe(2_760);
});

it('beside a job, the business is a side activity (1.220)', () => {
  const r = rules.computeReturn(
    household({
      employments: [{ gross: amt(70_000), pensionFund: amt(4_000) }],
      business: { turnover: amt(9_000), costsOther: amt(2_000) },
      pillar3a: amt(7_258),
    }),
  );
  expect(lines(r)).toMatchObject({ '1.110 p1': 66_000, '1.220 p1': 7_000, '4.130 p1': -7_258 });
  expect(lines(r)['1.210 p1']).toBeUndefined();
  // The side job's flat costs (2.140) are the salaried ones': none for a business.
  expect(lines(r)['2.140 p1']).toBeUndefined();
});

it('a couple’s businesses each have their line, and share the wealth lines', () => {
  const two = rules.computeReturn(
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', business: { turnover: amt(9_000), currentAssets: amt(3_000) } },
          { id: 'p2', business: { ...accounts, currentAssets: amt(2_000) } },
        ],
        household: { debts: amt(20_000) },
      },
    ),
  );
  expect(lines(two)).toMatchObject({ '1.210 p1': 9_000, '1.210 p2': 84_400 });
  expect(two.icc!.wealth.items.slice(0, 4).map((i) => [i.code, i.amount / 100])).toEqual([
    ['3.210', 40_000],
    ['3.570', 17_000],
    ['4.210', -20_000],
    ['4.220', -9_000],
  ]);
});

it('a loss of the year leaves nothing to tax, and no pillar 3a', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, turnover: amt(37_000) }, pillar3a: amt(5_000) }),
  );
  expect(r.icc?.taxableIncome.amount).toBe(0);
  expect(r.ifd?.taxableIncome.amount).toBe(0);
  expect(lines(r)['4.130 p1'] ?? 0).toBe(0);
  expect(r.notCounted).toContainEqual(BUSINESS_SAID.lossCarried);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

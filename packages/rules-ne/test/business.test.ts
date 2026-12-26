// Self-employment, the simple case, in Neuchâtel (src/business.ts): a business worked out by hand from
// the guide (p. 16 to 18, 35, 40 and 42) and the law, a couple with a loss, and what is refused. No
// worked example with a business is in the canton's documents. Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type NeTaxResult, type NeuchatelCantonal } from '../src/index.js';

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
  more: Partial<HouseholdInput<NeuchatelCantonal>> = {},
): HouseholdInput<NeuchatelCantonal> => ({
  taxYear: 2026,
  commune: 6458,
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  ...more,
});
const lines = (r: NeTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Neuchâtel, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts: 84,400.
  // Losses not deducted yet are line 6.6: 5,000 for the canton, 4,000 for the federal tax. Pillar 3a
  // without a pension fund: 20 % of the result, 16,880, of 20,000 paid. Premiums 4,800, at most 2,500
  // (they pay into pillar 3a). Canton: 84,400 + 200 - 5,000 - 16,880 - 2,500 = 60,220, in hundreds
  // 60,200. Federal: 84,400 + 200 - 4,000 - 16,880 - 1,800 = 61,920.
  // Wealth: 40,000 + 33,000 = 73,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '1.21 p1': 84_400,
      '3.1 household': 200,
      '6.1-3a p1': -16_880,
      '6.6 p1': -5_000,
      '6.8 household': -2_500,
    });
    expect(lines(r, 'ifd')).toEqual({
      '1.21 p1': 84_400,
      '3.1 household': 200,
      '6.1-3a p1': -16_880,
      '6.6 p1': -4_000,
      '6.8 household': -1_800,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(60_200));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.amount])).toEqual([
      ['1.21', chf(33_000)],
      ['3.1', chf(40_000)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(73_000));
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('1.21')).toMatch(/ne-2025-guide-instructions-generales-pp p\. 17/);
    expect(cited('1.21')).toMatch(/ne-na-law-lcdir art\. 21 \(p\. 10\)/);
    expect(cited('6.6')).toMatch(/p\. 40 \(chiffre 6\.6\)/);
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
        cantonal: { children: [{ band: 'under14' }] },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Line 6.9: 25 % of the lower income, 1,100.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '1.22 p2': 4_400,
    '6.1-3a p2': -880,
    '6.9 household': -1_100,
    '6.13 household': -5_000,
  });

  // A loss comes off the other's salary; no 3a, nothing for two earners (guide p. 35 and 42).
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({ '1.22 p2': -18_600, '6.13 household': -5_000 });
    expect(lines(loss, tax)['6.9 household']).toBeUndefined();
    expect(lines(loss, tax)['6.1-3a p2'] ?? 0).toBe(0);
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['1.13 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['1.13 p1']).toBe(2_760);
});

it('beside a job, the business is a side activity (1.24)', () => {
  const r = rules.computeReturn(
    household({
      employments: [{ gross: amt(70_000), pensionFund: amt(4_000) }],
      business: { turnover: amt(9_000), costsOther: amt(2_000), currentAssets: amt(3_000) },
      pillar3a: amt(7_258),
    }),
  );
  expect(lines(r)).toMatchObject({ '1.11 p1': 66_000, '1.24 p1': 7_000, '6.1-3a p1': -7_258 });
  expect(lines(r)['1.21 p1']).toBeUndefined();
  // The side job's flat costs (6.5) are the salaried ones': none for a business.
  expect(lines(r)['6.5 p1']).toBeUndefined();
  expect(r.icc!.wealth.items.map((i) => [i.code, i.amount / 100])).toContainEqual(['1.24', 3_000]);
});

it('a loss of the year leaves nothing to tax, and no pillar 3a', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, turnover: amt(37_000) }, pillar3a: amt(5_000) }),
  );
  expect(r.icc?.taxableIncome.amount).toBe(0);
  expect(r.ifd?.taxableIncome.amount).toBe(0);
  expect(lines(r)['6.1-3a p1'] ?? 0).toBe(0);
  expect(r.notCounted).toContainEqual(BUSINESS_SAID.lossCarried);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

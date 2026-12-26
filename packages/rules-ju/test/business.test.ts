// Self-employment, the simple case, in Jura (src/business.ts): a business worked out by hand from
// the guide, the return and the law (no worked example with a business is in the Jura documents), a
// couple with a loss, and what is refused. Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type JuraCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Person = HouseholdInput['people'][number];
type Business = NonNullable<Person['business']>;
type Result = ReturnType<typeof rules.computeReturn>;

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
  more: Partial<HouseholdInput<JuraCantonal>> = {},
): HouseholdInput<JuraCantonal> => ({
  taxYear: 2026,
  commune: 'Porrentruy',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(90_000), income: amt(200) }],
  cantonal: { church: { p1: 'none' } },
  ...more,
});
const lines = (r: Result, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Porrentruy, 2026', () => {
  // Accounts: 140,000 less costs 47,000 = 93,000 on 140. The own contributions, 8,600, on 182, and
  // the losses not deducted yet on 180: 5,000 for the canton, 4,000 for the federal tax. Pillar 3a
  // without a pension fund: 20 % of the income from work, 93,000 - 8,600 = 84,400: 16,880 of 20,000
  // paid. The guide doesn't say whether the losses lower it (p. 30): the result says so.
  // Canton: 84,400 - 5,000 + 200 - 16,880 - 3,400 = 59,320, in hundreds 59,300.
  // Federal: 84,400 - 4,000 + 200 - 16,880 - 1,800 = 61,920.
  // Wealth: 90,000 + 42,000 - 9,000 = 123,000, less 28,500 = 94,500, in thousands 94,000.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '140 p1': 93_000,
      '180 p1': -5_000,
      '182 p1': -8_600,
      '340 household': 200,
      '520 p1': -16_880,
      '525 household': -3_400,
    });
    expect(lines(r, 'ifd')).toMatchObject({
      '140 p1': 93_000,
      '180 p1': -4_000,
      '182 p1': -8_600,
      '520 p1': -16_880,
      '525 household': -1_800,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(59_300));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 612 at 58,000, then 39 x 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    const w = r.icc!.wealth;
    const at = (code: string) => w.items.find((i) => i.code === code)?.amount;
    expect([at('735'), at('810')]).toEqual([chf(42_000), chf(-9_000)]);
    expect(w.netWealth.amount).toBe(chf(123_000));
  });

  it('cites the guide, the return and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('140')).toMatch(/ju-2025-guide-general p\. 20/);
    expect(cited('182')).toMatch(/ju-2025-form-di p\. 2 \(code 182\)/);
    // The return has one amount, the canton's.
    expect(r.assumptions).toContainEqual(BUSINESS_SAID.lossesDiffer);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
    expect(r.limits.filter((l) => l.code === '520').map((l) => [l.tax, l.limit])).toEqual([
      ['both', chf(16_880)],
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
        cantonal: {
          church: { p1: 'none', p2: 'none' },
          workRate: { p1: 100 },
          children: [{ age: 'child', under14: true }],
        },
      },
    );
  // 60,000 - 47,000 = 13,000 on 140, 8,600 on 182: 4,400, 3a at most 880.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(profit, tax)).toMatchObject({
      '140 p2': 13_000,
      '182 p2': -8_600,
      '520 p2': -880,
      '555 household': -5_000,
    });
  }

  // A loss comes off the other's salary: no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  for (const tax of ['icc', 'ifd'] as const) {
    expect(lines(loss, tax)).toMatchObject({
      '140 p2': -10_000,
      '182 p2': -8_600,
      '555 household': -5_000,
    });
    expect(lines(loss, tax)['520 p2'] ?? 0).toBe(0);
    expect(Object.keys(lines(loss, tax)).filter((k) => k.startsWith('575'))).toEqual([]);
  }
});

it('the family allowances the fund paid have the return’s own line', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r)['190 p1']).toBe(2_760);
  expect(lines(r, 'ifd')['190 p1']).toBe(2_760);
});

it('beside a job, the business is a side activity (170)', () => {
  const r = rules.computeReturn(
    household(
      {
        employments: [{ gross: amt(70_000), pensionFund: amt(4_000) }],
        business: { turnover: amt(9_000), costsOther: amt(2_000) },
        pillar3a: amt(7_258),
      },
      { cantonal: { church: { p1: 'none' }, workRate: { p1: 100 } } },
    ),
  );
  expect(r.unsupported).toEqual([]);
  expect(lines(r)).toMatchObject({ '100 p1': 66_000, '170 p1': 7_000, '520 p1': -7_258 });
  expect(lines(r)['140 p1']).toBeUndefined();
});

it('a loss of the year leaves nothing to tax, and no pillar 3a', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, turnover: amt(37_000) }, pillar3a: amt(5_000) }),
  );
  expect(r.icc?.taxableIncome.amount).toBe(0);
  expect(r.ifd?.taxableIncome.amount).toBe(0);
  expect(lines(r)['520 p1'] ?? 0).toBe(0);
  expect(r.notCounted).toContainEqual(BUSINESS_SAID.lossCarried);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

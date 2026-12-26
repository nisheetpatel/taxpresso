// Self-employment, the simple case, in Lucerne (src/business.ts): a business worked out by hand from
// the guide and the law, the example of the canton's tax manual, a couple with a loss, and what is
// refused. Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type LucerneCantonal, type LuTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<LucerneCantonal>> = {},
): HouseholdInput<LucerneCantonal> => ({
  taxYear: 2026,
  commune: 'Luzern',
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: {},
  ...more,
});
const lines = (r: LuTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in Luzern, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts:
  // 84,400 on 110. Losses not deducted yet, on 290: 5,000 for the canton, 4,000 for the federal tax.
  // Pillar 3a without a pension fund: 20 % of 84,400 = 16,880 of the 20,000 paid.
  // Securities: 200 less 0.3 % of 40,000 = 80.
  // Canton: 84,400 + 80 - 16,880 - 2,600 - 5,000 = 60,000, the Nettoeinkommen, above the limit of
  // the degressive deduction.
  // Federal, from 60,000: 2,600 added back, the losses 1,000 lower, less 1,800: 61,800.
  // Wealth: 40,000 + 42,000 - 9,000 - 62,500 = 10,500.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '110 p1': 84_400,
      'WV4 household': 200,
      'WV6 household': -120,
      '260 p1': -16_880,
      '270 household': -2_600,
      '290 household': -5_000,
    });
    expect(r.icc?.incomeAfterDeductions.amount).toBe(chf(60_000));
    expect(r.icc?.taxableIncome.amount).toBe(chf(60_000));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['400', 'household', chf(40_000)],
      ['430', 'p1', chf(42_000)],
      ['462', 'household', chf(-9_000)],
      ['473', 'household', chf(-62_500)],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(10_500));
  });

  it('the federal sheet puts the losses right where the two taxes differ', () => {
    expect(lines(r, 'ifd')).toEqual({
      'E1 household': 60_000,
      'E5 household': 2_600,
      'EV household': 1_000,
      'E10 household': -1_800,
    });
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_800));
    // 612 at 58,000, then 38 x 2.97 = 112.86: 724.86, 724.85 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(724.85));
    expect(r.assumptions.map((x) => x.en).join(' ')).toMatch(/one line for both taxes/);
    const same = rules.computeReturn(
      household({
        business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(5_000) } },
      }),
    );
    expect(lines(same, 'ifd')['EV household']).toBeUndefined();
    expect(same.assumptions.map((x) => x.en).join(' ')).not.toMatch(/one line for both taxes/);
  });

  it('cites the guide and the law', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('110')).toMatch(/lu-2026-guide-wegleitung p\. 21/);
    expect(cited('290')).toMatch(/§ 38/);
    expect(r.ifd!.items.find((i) => i.code === 'EV')!.sources.join(' ')).toMatch(/art\. 31/);
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
  });
});

it('a loss comes off the other income of the year (Steuerbuch Band 2, § 38 Nr. 1, Beispiel 1)', () => {
  // The manual's example: a loss of 40,000 and 70,000 of income from wealth leave 30,000.
  const r = rules.computeReturn(
    household(
      { business: { turnover: amt(20_000), costsOther: amt(60_000) } },
      { household: {}, movable: [{ owner: 'p1', income: amt(70_000) }] },
    ),
  );
  expect(r.icc?.incomeAfterDeductions.amount).toBe(chf(30_000));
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
        cantonal: { children: [{ under14: true, livesWithYou: true }] },
      },
    );
  // 60,000 - 47,000 - 8,600 = 4,400, 3a at most 880. Line 326: 3,520, the balance of the accounts
  // less the 3a, under the maximum of 5,000 (StV § 13); the federal one 3,520 too.
  const profit = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
  expect(profit.unsupported).toEqual([]);
  expect(lines(profit)).toMatchObject({
    '111 p2': 4_400,
    '261 p2': -880,
    '326 household': -3_520,
    '360 household': -5_000,
  });
  expect(lines(profit, 'ifd')).toMatchObject({ 'E17 household': -3_520, 'E18 household': -5_000 });

  // Losses of earlier years don't lower the income of the two-earner deduction.
  const earlier = rules.computeReturn(
    couple({
      ...accounts,
      turnover: amt(60_000),
      priorLosses: { cantonal: amt(2_000), federal: amt(2_000) },
    }),
  );
  expect(lines(earlier)['326 household']).toBe(-3_520);

  // A loss comes off the other's salary; no 3a, nothing for two earners, the childcare counts.
  const loss = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
  expect(lines(loss)).toMatchObject({ '111 p2': -18_600, '360 household': -5_000 });
  expect(lines(loss)['326 household']).toBeUndefined();
  expect(lines(loss)['261 p2'] ?? 0).toBe(0);
  expect(lines(loss, 'ifd')['E18 household']).toBe(-5_000);
  expect(lines(loss, 'ifd')['E17 household']).toBeUndefined();
});

it('beside a job, the business is a side activity; the family allowances have their own line', () => {
  const r = rules.computeReturn(
    household({
      employments: [{ gross: amt(70_000), pensionFund: amt(4_000) }],
      business: { turnover: amt(9_000), costsOther: amt(2_000), familyAllowances: amt(2_760) },
      pillar3a: amt(7_258),
    }),
  );
  expect(lines(r)).toMatchObject({
    '100 p1': 66_000,
    '114 p1': 7_000,
    '145 household': 2_760,
    '260 p1': -7_258,
  });
  expect(lines(r)['110 p1']).toBeUndefined();
});

it('a business’s debts go with the private ones on 462', () => {
  const r = rules.computeReturn(
    household(
      { business: accounts },
      { household: { debts: amt(20_000), healthPremiums: amt(4_800) } },
    ),
  );
  expect(r.icc?.wealth.items.filter((i) => i.code === '462').map((i) => i.amount)).toEqual([
    chf(-29_000),
  ]);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

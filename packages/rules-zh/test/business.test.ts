// Self-employment, the simple case, in Zurich (src/business.ts): a business worked out by hand from
// the guide, the law and the tariffs, one beside a salary, a couple with a loss, and what is
// refused. No worked example with a business is in the Zurich documents. Synthetic people only.
import {
  BUSINESS_OUTSIDE,
  BUSINESS_REFUSED,
  BUSINESS_SAID,
  type HouseholdInput,
} from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ZurichCantonal, type ZhTaxResult } from '../src/index.js';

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
  more: Partial<HouseholdInput<ZurichCantonal>> = {},
): HouseholdInput<ZurichCantonal> => ({
  taxYear: 2026,
  commune: 261,
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  ...more,
});
const lines = (r: ZhTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [`${i.code} ${i.person}`, i.amount / 100]));

describe('a business in the City of Zurich, 2026', () => {
  // Revenue 140,000 less charges 47,000: 93,000. Own contributions 8,600, on line 280, not on 120.
  // Losses not deducted yet: 5,000 for the canton, 4,000 for the federal tax: 120 = 88,000 (89,000).
  // Pillar 3a without a pension fund: 20 % of 93,000 - 8,600 = 84,400: 16,880 of the 20,000 paid.
  // 199 = 88,200; 299 = 8,600 + 16,880 + 2,900 = 28,380; 390 = 59,820, taken as 59,800. Basic
  // tariff: 2,638 at 58,800, then 1,000 x 8 % = 80: 2,718. Staatssteuer 95 % = 2,582.10;
  // Gemeindesteuer 119 % = 3,234.42, to 5 Rappen 3,234.40; Personalsteuer 24: 5,840.50.
  // Wealth 40,000 + (30,000 + 12,000 - 9,000) = 73,000: under the free 81,000.
  // Federal: 89,200 - 8,600 - 16,880 - 1,800 = 61,920, taken as 61,900: 612 at 58,000, then 39 x
  // 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
  const r = rules.computeReturn(
    household({
      business: {
        ...accounts,
        priorLosses: { cantonal: amt(5_000), federal: amt(4_000) },
      },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      '120 p1': 88_000,
      '150 household': 200,
      '260 p1': -16_880,
      '270 household': -2_900,
      '280 p1': -8_600,
    });
    expect(lines(r, 'ifd')).toEqual({
      '120 p1': 89_000,
      '150 household': 200,
      '260 p1': -16_880,
      '270 household': -1_800,
      '280 p1': -8_600,
    });
    expect(r.icc?.wealth.items.map((i) => [i.code, i.person, i.amount])).toEqual([
      ['400', 'household', chf(40_000)],
      ['430', 'household', chf(33_000)],
    ]);
  });

  it('the taxes', () => {
    expect(r.icc?.taxableIncome.amount).toBe(chf(59_820));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(73_000));
    expect(r.icc?.taxes.total.amount).toBe(chf(5_840.5));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.total).toBe(chf(6_568.3));
  });

  it('says how it was counted', () => {
    for (const x of [BUSINESS_SAID.asGiven, BUSINESS_SAID.bank, BUSINESS_SAID.lossesDiffer]) {
      expect(r.assumptions).toContainEqual(x);
    }
    expect(r.unverifiedRules).toContainEqual(BUSINESS_SAID.losses3a);
    const cited = r.icc!.items.find((i) => i.code === '120')!.sources.join(' ');
    expect(cited).toMatch(/zh-2025-guide-natuerliche-personen p\. 10/);
    expect(cited).toMatch(/§ 29/);
  });
});

describe('a business beside a salary', () => {
  const salary = {
    gross: amt(60_000),
    socialContributions: amt(3_840),
    pensionFund: amt(2_500),
  };

  it('goes to the side line, and the employee’s pension fund sets the pillar 3a limit', () => {
    const r = rules.computeReturn(
      household({ employments: [salary], business: accounts, pillar3a: amt(20_000) }),
    );
    expect(lines(r)).toMatchObject({
      '100 p1': 53_660,
      '122 p1': 93_000,
      '280 p1': -8_600,
      '260 p1': -7_258,
    });
    expect(r.assumptions.some((t) => /line 122.*line 120/.test(t.en))).toBe(true);
    // The flat professional costs are the salary's alone: 3 % of 53,660 is under the minimum.
    expect(lines(r)['220 p1']).toBe(-2_000);
  });

  it('adds a pension fund buy-in and the own contributions on line 280, once', () => {
    const r = rules.computeReturn(
      household({ employments: [salary], business: accounts, pensionBuyIn: amt(5_000) }),
    );
    expect(r.icc!.items.filter((i) => i.code === '280')).toHaveLength(1);
    expect(lines(r)['280 p1']).toBe(-13_600);
    expect(lines(r, 'ifd')['280 p1']).toBe(-13_600);
  });
});

describe('a couple, one of them with a loss', () => {
  const couple = (business: Business) =>
    household(
      {},
      {
        civilStatus: 'married',
        people: [
          { id: 'p1', employments: [{ gross: amt(100_000), pensionFund: amt(6_000) }] },
          { id: 'p2', business, pillar3a: amt(1_000) },
        ],
        children: [{ custody: 'full', livesWithYou: true, under14: true }],
        household: { childcare: amt(5_000) },
      },
    );

  it('takes the loss off the other’s salary, without a two-earner or a 3a deduction', () => {
    const r = rules.computeReturn(couple({ ...accounts, turnover: amt(37_000) }));
    expect(lines(r)['121 p2']).toBe(-10_000);
    expect(lines(r)['281 p2']).toBeUndefined();
    expect(lines(r)['290 household']).toBeUndefined();
    expect(lines(r)['261 p2']).toBeUndefined();
    // Both work, also in a year of loss: the childcare counts.
    expect(lines(r)['376 household']).toBe(-5_000);
    expect(lines(r, 'ifd')['376 household']).toBe(-5_000);
  });

  it('gives the two-earner deduction on the lower income after its own contributions', () => {
    const r = rules.computeReturn(couple({ ...accounts, turnover: amt(60_000) }));
    // 13,000 - 8,600 = 4,400 before 3a: 20 % is 880; 3,520 is left, under the maximum.
    expect(lines(r)['261 p2']).toBe(-880);
    expect(lines(r)['290 household']).toBe(-3_520);
  });
});

describe('what isn’t in yet', () => {
  it('a rough profit stands in for the accounts, as an estimate', () => {
    const r = rules.computeReturn(
      household({ business: {}, selfEmploymentProfit: { ...amt(80_000), status: 'estimate' } }),
    );
    expect(lines(r)['120 p1']).toBe(80_000);
    expect(r.estimates.length).toBeGreaterThan(0);
  });

  it('nothing is counted without any figure, and it is said', () => {
    const r = rules.computeReturn(household({ business: { avsYear: amt(3_000) } }));
    expect(lines(r)['120 p1']).toBeUndefined();
    expect(lines(r)['280 p1']).toBeUndefined();
    expect(r.notCounted).toContainEqual(BUSINESS_SAID.noAccounts);
  });

  it('the family allowances the fund paid directly are income, on the line for allowances', () => {
    const r = rules.computeReturn(
      household({ business: { ...accounts, familyAllowances: amt(2_580) } }),
    );
    expect(lines(r)['142 p1']).toBe(2_580);
    expect(lines(r, 'ifd')['142 p1']).toBe(2_580);
  });
});

it('refuses what is outside the simple case, another year and part of a year', () => {
  const none = (h: HouseholdInput<ZurichCantonal>) => {
    const r = rules.computeReturn(h);
    expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
    return r.unsupported;
  };
  expect(none(household({ business: { refused: [BUSINESS_OUTSIDE.vat!] } }))).toEqual([
    BUSINESS_OUTSIDE.vat,
  ]);
  expect(none(household({ business: accounts }, { taxYear: 2025 }))).toEqual([
    BUSINESS_REFUSED.year,
  ]);
  expect(
    none(household({ business: accounts }, { period: { kind: 'departure', date: '2026-05-31' } }))
      .length,
  ).toBeGreaterThan(0);
});

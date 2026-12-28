// Self-employment, the simple case, in Thurgau (src/business.ts): a business worked out by hand from
// the law, the worked example of the tax practice on losses (StP 32 Nr. 1: a loss of 90,000 beside a
// spouse's salary, then a profit of 25,000 with 20 % of it in pillar 3a), and what is refused.
// Synthetic people only.
import { BUSINESS_OUTSIDE, BUSINESS_SAID, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, TG_BUSINESS, type TgTaxResult, type ThurgauCantonal } from '../src/index.js';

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
  more: Partial<HouseholdInput<ThurgauCantonal>> = {},
): HouseholdInput<ThurgauCantonal> => ({
  taxYear: 2026,
  commune: 4566,
  civilStatus: 'single',
  people: [{ id: 'p1', ...person }],
  household: { healthPremiums: amt(4_800) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  ...more,
});
const lines = (r: TgTaxResult, tax: 'icc' | 'ifd' = 'icc') =>
  Object.fromEntries((r[tax]?.items ?? []).map((i) => [i.code, i.amount / 100]));

describe('a business in Thurgau, 2026', () => {
  // Income 140,000 less costs 47,000 and the own contributions 8,600, booked in the accounts: 84,400.
  // Losses not deducted yet: 5,000 for the canton, 4,000 for the federal tax. Pillar 3a without a
  // pension fund: 20 % of the year's result, 16,880, of the 20,000 paid.
  // Canton: 84,400 + 200 - 16,880 - 3,500 - 5,000 = 59,220.
  // Federal: 84,400 + 200 - 16,880 - 1,800 - 4,000 = 61,920.
  // Wealth: 40,000 + 42,000 - 9,000 = 73,000, under the 100,000 that are free.
  const r = rules.computeReturn(
    household({
      business: { ...accounts, priorLosses: { cantonal: amt(5_000), federal: amt(4_000) } },
      pillar3a: amt(20_000),
    }),
  );

  it('the lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toEqual({
      'selbstaendig-p1': 84_400,
      wertschriften: 200,
      'saeule3a-p1': -16_880,
      versicherung: -3_500,
      verluste: -5_000,
    });
    expect(lines(r, 'ifd')).toEqual({
      'selbstaendig-p1': 84_400,
      wertschriften: 200,
      'saeule3a-p1': -16_880,
      versicherung: -1_800,
      verluste: -4_000,
    });
    expect(r.icc?.taxableIncome.amount).toBe(chf(59_220));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(61_920));
    // 612 at 58,000, then 39 x 2.97 = 115.83: 727.83, 727.80 to 5 Rappen.
    expect(r.ifd?.tax.amount).toBe(chf(727.8));
    expect(r.icc?.wealth.items.map((i) => [i.code, i.amount / 100])).toEqual([
      ['v-wertschriften', 40_000],
      ['v-geschaeft', 42_000],
      ['geschaeftsschulden', -9_000],
      ['freibetrag', -100_000],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(0));
  });

  it('cites the law and the practice', () => {
    const cited = (code: string) => r.icc!.items.find((i) => i.code === code)!.sources.join(' ');
    expect(cited('selbstaendig-p1')).toMatch(/tg-na-law-steuergesetz § 20/);
    expect(cited('verluste')).toMatch(/tg-na-stp-32-1-verluste/);
    // The worked example settles the pillar 3a after earlier losses: nothing to ask there.
    expect(r.unverifiedRules).not.toContainEqual(BUSINESS_SAID.losses3a);
    for (const note of TG_BUSINESS.notes!) expect(r.assumptions).toContainEqual(note);
  });
});

describe('the worked example of StP 32 Nr. 1', () => {
  const couple = (business: Business, pillar3a = 0): HouseholdInput<ThurgauCantonal> => ({
    taxYear: 2026,
    commune: 4566,
    civilStatus: 'married',
    people: [
      { id: 'p1', business, ...(pillar3a ? { pillar3a: amt(pillar3a) } : {}) },
      // 30,000 less 4,000 of costs: the flat 2,000 and 2,000 of travel.
      { id: 'p2', employments: [{ gross: amt(30_000) }], commuteCost: amt(2_000) },
    ],
    household: { healthPremiums: amt(7_000) },
    movable: [{ owner: 'household', value: amt(150_000), income: amt(3_000) }],
  });
  /** What is left before the general deductions (insurance), which the example leaves out. */
  const before = (r: TgTaxResult) =>
    Object.entries(lines(r))
      .filter(([code]) => code !== 'versicherung')
      .reduce((s, [, francs]) => s + francs, 0);

  it('4.1: a loss of 90,000 leaves 61,000 to carry forward, and no income tax', () => {
    const r = rules.computeReturn(couple({ turnover: amt(10_000), costsOther: amt(100_000) }));
    expect(r.unsupported).toEqual([]);
    expect(lines(r)).toMatchObject({
      'selbstaendig-p1': -90_000,
      'lohn-p2': 30_000,
      'fahrkosten-p2': -2_000,
      'berufskosten-p2': -2_000,
      wertschriften: 3_000,
    });
    expect(before(r)).toBe(-61_000);
    expect(r.icc!.taxableIncome.amount).toBe(0);
    expect(r.ifd!.taxableIncome.amount).toBe(0);
  });

  it('4.2: the next year’s 25,000 pays 5,000 into pillar 3a, and the losses take the 49,000 left', () => {
    const business: Business = {
      turnover: amt(35_000),
      costsOther: amt(10_000),
      priorLosses: { cantonal: amt(61_000), federal: amt(61_000) },
    };
    const r = rules.computeReturn(couple(business, 7_000));
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(lines(r, tax)).toMatchObject({ 'selbstaendig-p1': 25_000, 'saeule3a-p1': -5_000 });
      expect(r[tax]!.taxableIncome.amount).toBe(0);
    }
    const without = rules.computeReturn(couple({ ...business, priorLosses: undefined }, 7_000));
    expect(before(without)).toBe(49_000);
  });
});

it('the family allowances the fund paid have a line of their own', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, familyAllowances: amt(2_760) } }),
  );
  expect(lines(r).familienzulagen).toBe(2_760);
  expect(lines(r, 'ifd').familienzulagen).toBe(2_760);
});

it('a loss of the year: no pillar 3a', () => {
  const r = rules.computeReturn(
    household({ business: { ...accounts, turnover: amt(37_000) }, pillar3a: amt(5_000) }),
  );
  expect(lines(r)['selbstaendig-p1']).toBe(-18_600);
  expect(lines(r)['saeule3a-p1'] ?? 0).toBe(0);
  expect(lines(r, 'ifd')['saeule3a-p1'] ?? 0).toBe(0);
});

it('a business beside a job keeps its line, and a couple’s businesses share the wealth lines', () => {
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
  expect(lines(two)).toMatchObject({
    'lohn-p1': 70_000,
    'selbstaendig-p1': 9_000,
    'selbstaendig-p2': 84_400,
  });
  expect(two.icc!.wealth.items.map((i) => [i.code, i.amount / 100])).toEqual([
    ['v-wertschriften', 40_000],
    ['v-geschaeft', 17_000],
    ['privatschulden', -20_000],
    ['geschaeftsschulden', -10_000],
    ['freibetrag', -200_000],
  ]);
});

it('refuses what is outside the simple case', () => {
  const r = rules.computeReturn(household({ business: { refused: [BUSINESS_OUTSIDE.farm!] } }));
  expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
  expect(r.unsupported).toEqual([BUSINESS_OUTSIDE.farm]);
});

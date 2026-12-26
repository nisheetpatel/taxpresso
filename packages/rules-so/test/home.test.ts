// The home its owners live in, in Solothurn (src/home.ts): a household worked out by hand from the
// law, the federal rental value a quarter higher up to a Katasterwert of 240,000, the flat upkeep on
// two days, and what is refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  rules,
  SO_HOME,
  SO_TURNS_TEN,
  type SolothurnCantonal,
  type SoTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** Someone single in Olten, in no church, who owns the flat they live in. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<SolothurnCantonal>> = {},
): HouseholdInput<SolothurnCantonal> => ({
  taxYear: 2026,
  commune: 2581,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(85_000), socialContributions: amt(5_440), pensionFund: amt(5_100) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(1_200),
      mealDays: 200,
      pillar3a: amt(7_258),
    },
  ],
  household: { healthPremiums: amt(4_800), debts: amt(100_000), debtInterest: amt(2_500) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(80) }],
  cantonal: { church: { p1: 'none' } },
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 1990,
          taxValue: amt(180_000),
          rentalValue: amt(16_000),
          ...home,
        },
      }
    : {}),
  ...more,
});
const compute = (input: HouseholdInput<SolothurnCantonal>): SoTaxResult =>
  rules.computeReturn(input);
const line = (r: SoTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('a flat of its own in Olten, 2026', () => {
  // Net salary 74,460, interest 80, Mietwert 16,000: 90,540. Off: travel 1,200, meals 3,000, 3 % of
  // 74,460 = 2,234, 3a 7,258, premiums 2,600, the flat upkeep 20 % = 3,200, interest 2,500: 21,992.
  // Taxable 68,548: 3,661.50 + 12,848 x 10.5 % = 5,010.54.
  // Wealth 180,000 + 40,000 - 100,000 - 60,000 = 60,000: 37.50 + 10 = 47.50.
  // 5,058.04 x 104 % = 5,260.36, x 108 % = 5,462.68, each to 5 centimes; the personal tax 80.
  const r = compute(household());

  it('the lines and the taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(line(r, 'mietwert')).toBe(chf(16_000));
    expect(line(r, 'liegenschaft-unterhalt')).toBe(chf(-3_200));
    expect(line(r, 'schuldzinsen')).toBe(chf(-2_500));
    expect(r.icc?.taxableIncome.amount).toBe(chf(68_548));
    expect(r.icc?.taxes.simpleIncome.amount).toBe(chf(5_010.54));
    expect(r.icc?.wealth.items.find((i) => i.code === 'liegenschaft')?.amount).toBe(chf(180_000));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(60_000));
    expect(r.icc?.taxes.simpleWealth.amount).toBe(chf(47.5));
    expect(r.icc?.taxes.cantonal.amount).toBe(chf(5_260.35));
    expect(r.icc?.taxes.communal.amount).toBe(chf(5_462.7));
    expect(r.icc?.taxes.total.amount).toBe(chf(5_260.35 + 5_462.7 + 80));
  });

  it('the same cantonal taxes as someone with that income and wealth from elsewhere', () => {
    // 16,000 - 3,200 - 2,500 = 10,300; 180,000 - 100,000 = 80,000.
    const like = compute(
      household(null, {
        household: {
          healthPremiums: amt(4_800),
          otherIncome: amt(10_300),
          otherAssets: amt(80_000),
        },
      }),
    );
    expect(r.icc?.taxes.total.amount).toBe(like.icc?.taxes.total.amount);
  });

  it('for the federal tax, 25 % more rental value for a Katasterwert up to 240,000', () => {
    // 20,000, and 20 % of it off: 4,000. 74,460 + 80 + 20,000 less travel 1,200, meals 3,000, costs
    // 2,234, 3a 7,258, premiums 1,800, upkeep 4,000 and interest 2,500 = 72,548.
    expect(line(r, 'mietwert', 'ifd')).toBe(chf(20_000));
    expect(line(r, 'liegenschaft-unterhalt', 'ifd')).toBe(chf(-4_000));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(72_548));
    const at = (taxValue: number) => compute(household({ taxValue: amt(taxValue) }));
    expect(line(at(240_000), 'mietwert', 'ifd')).toBe(chf(20_000));
    // Above it, the canton's own value: 74,460 + 80 + 16,000 - 21,192 = 69,348.
    expect(line(at(240_001), 'mietwert', 'ifd')).toBe(chf(16_000));
    expect(at(240_001).ifd?.taxableIncome.amount).toBe(chf(69_348));
    expect(line(at(240_001), 'mietwert')).toBe(chf(16_000));
  });

  it('no final figure while the Katasterwert is missing: it decides the federal value too', () => {
    const without = { ...household().home! };
    delete without.taxValue;
    const open = compute({ ...household(), home: without });
    expect(open.complete).toBe(false);
    expect(line(open, 'mietwert', 'ifd')).toBeUndefined();
    expect(open.incomplete.map((t) => t.en).join(' ')).toMatch(/Katasterwert/);
    expect(open.incomplete.map((t) => t.en).join(' ')).toMatch(/federal/);
  });
});

describe('the upkeep (§ 39 Abs. 4, StVO 16 § 11)', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = compute(household({ taxValue: amt(300_000), ...home }));
    return [line(r, 'liegenschaft-unterhalt'), line(r, 'liegenschaft-unterhalt', 'ifd')];
  };

  it('10 % under ten years, 20 % from ten: the canton at the end of the year, the federal tax at its start', () => {
    expect(upkeep({ built: 2017 })).toEqual([chf(-1_600), chf(-1_600)]);
    expect(upkeep({ built: 2016 })).toEqual([chf(-3_200), chf(-1_600)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-3_200), chf(-3_200)]);
    const said = (built: number) =>
      compute(household({ built })).unverifiedRules.some((n) => n.en === SO_TURNS_TEN.en);
    expect([said(2017), said(2016), said(2015)]).toEqual([false, true, false]);
  });

  it('the actual costs when they are higher', () => {
    expect(upkeep({ upkeep: amt(9_000) })).toEqual([chf(-9_000), chf(-9_000)]);
    expect(upkeep({ upkeep: amt(3_000) })).toEqual([chf(-3_200), chf(-3_200)]);
  });

  it('one choice for both taxes when they would part, the cheaper one', () => {
    // Up to 240,000: flat 3,200 for the canton and 4,000 for the federal tax; invoices of 3,600.
    const r = compute(household({ upkeep: amt(3_600) }));
    const pair = [line(r, 'liegenschaft-unterhalt'), line(r, 'liegenschaft-unterhalt', 'ifd')];
    const flat = [chf(-3_200), chf(-4_000)];
    const actual = [chf(-3_600), chf(-3_600)];
    const total = (home: Partial<Home>) => compute(household(home)).total!;
    expect([flat, actual]).toContainEqual(pair);
    // 400 more off at 10.5 % x 212 % is worth more than 400 at the federal rate.
    expect(pair).toEqual(actual);
    expect(total({ upkeep: amt(3_600) })).toBeLessThan(total({}));
  });
});

it('interest up to the gross income from wealth plus 50,000 (§ 41 Abs. 1 Bst. a)', () => {
  const at = (interest: number) =>
    compute(household({}, { household: { debts: amt(900_000), debtInterest: amt(interest) } }));
  // The canton: 80 + 16,000 + 50,000 = 66,080. The federal tax, on its own rental value: 70,080.
  expect(line(at(66_080), 'schuldzinsen')).toBe(chf(-66_080));
  expect(line(at(70_000), 'schuldzinsen')).toBe(chf(-66_080));
  expect(line(at(70_000), 'schuldzinsen', 'ifd')).toBe(chf(-70_000));
  expect(line(at(80_000), 'schuldzinsen', 'ifd')).toBe(chf(-70_080));
});

describe('what is refused, each with its reason', () => {
  it.each([
    ['finished this year', household({ built: 2026 }), HOME_REFUSED.newHome.en],
    [
      'part of the year',
      { ...household(), period: { kind: 'arrival', date: '2026-05-01' } },
      HOME_REFUSED.partYear.en,
    ],
    ['part let', household({ refused: [HOME_OUTSIDE.part_let!] }), HOME_OUTSIDE.part_let!.en],
  ] as const)('%s', (_, input, reason) => {
    const r = compute(input);
    expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
    expect(r.unsupported.map((t) => t.en)).toContain(reason);
  });
});

it('no yearly property tax: the law names none', () => {
  expect(SO_HOME.propertyTax).toBeUndefined();
});

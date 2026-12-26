// The home its owners live in, in Basel-Stadt (src/home.ts): a household worked out by hand from
// Formular L and the guide, the limits, and what is refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { RENTAL_2026, rules, type BaselCantonal, type BsTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in Basel, 2026, who owns the flat they live in, built in 1990. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<BaselCantonal>> = {},
): HouseholdInput<BaselCantonal> => ({
  taxYear: 2026,
  commune: 'Basel',
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(110_000), socialContributions: amt(7_040), pensionFund: amt(7_700) },
      ],
      commuteMode: { by: 'bike' },
    },
  ],
  household: { healthPremiums: amt(4_800), debts: amt(500_000), debtInterest: amt(8_000) },
  movable: [{ owner: 'p1', value: amt(20_000), income: amt(100) }],
  cantonal: { workRate: { p1: 100 }, referenceAge: { p1: false }, church: false },
  ...(home
    ? { home: { kind: 'flat', owner: 'p1', built: 1990, taxValue: amt(800_000), ...home } }
    : {}),
  ...more,
});
const line = (r: BsTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('a flat of its own in Basel, 2026', () => {
  // Steuerwert 800,000. Canton: 3 % = 24,000, less 20 % = 4,800: 19,200. Federal tax: 4 % = 32,000,
  // less 20 % = 6,400: 25,600. Interest 8,000, under 100 + 24,000 + 50,000.
  const r = rules.computeReturn(household());

  it('the lines of both taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect([r.home?.icc.rental?.amount, r.home?.ifd.rental?.amount]).toEqual([
      chf(24_000),
      chf(32_000),
    ]);
    expect([line(r, '479'), line(r, '479', 'ifd')]).toEqual([chf(19_200), chf(25_600)]);
    expect([line(r, '550'), line(r, '550', 'ifd')]).toEqual([chf(-8_000), chf(-8_000)]);
    expect(r.icc?.wealth.items.find((i) => i.code === '821')?.amount).toBe(chf(800_000));
    // 820,000 less 500,000, or a little less for the accounts at the mean of value and yield.
    expect(r.icc?.wealth.netWealth.amount).toBeLessThanOrEqual(chf(320_000));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 19,200 - 8,000 = 11,200 for the canton, 25,600 - 8,000 = 17,600 for the federal tax.
    const like = (other: number) =>
      rules.computeReturn(
        household(null, {
          household: {
            healthPremiums: amt(4_800),
            otherIncome: amt(other),
            otherAssets: amt(300_000),
          },
        }),
      );
    expect(r.icc?.taxableIncome.amount).toBe(like(11_200).icc?.taxableIncome.amount);
    expect(r.icc?.taxes.total.amount).toBe(like(11_200).icc?.taxes.total.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like(17_600).ifd?.taxableIncome.amount);
    expect(r.ifd?.tax.amount).toBe(like(17_600).ifd?.tax.amount);
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

describe('the rental value', () => {
  it('has a maximum of 61,800 for the canton and 82,400 for the federal tax', () => {
    // Both are the rate on a Steuerwert of 2,060,000.
    const at = (value: number) => {
      const r = rules.computeReturn(
        household({ taxValue: amt(value) }, { household: { debts: amt(2_000_000) } }),
      );
      return r.home && [r.home.icc.rental?.amount, r.home.ifd.rental?.amount];
    };
    expect(at(2_059_000)).toEqual([chf(61_770), chf(82_360)]);
    expect(at(2_060_000)).toEqual([chf(61_800), chf(82_400)]);
    expect(at(2_500_000)).toEqual([chf(61_800), chf(82_400)]);
    expect(RENTAL_2026.source).toMatch(/bs-2026-communal-ansaetze-abzuege p\. 2/);
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [r.home?.icc.upkeep?.amount, r.home?.ifd.upkeep?.amount];
  };

  it('one choice for the property, the one that gives less tax in all', () => {
    expect(upkeep({ upkeep: amt(3_000) })).toEqual([chf(-4_800), chf(-6_400)]);
    expect(upkeep({ upkeep: amt(9_000) })).toEqual([chf(-9_000), chf(-9_000)]);
    const total = (home: Partial<Home>) => rules.computeReturn(household(home)).total!;
    for (const costs of [4_801, 5_000, 5_600, 6_200]) {
      const [flat, actual] = (['flat', 'actual'] as const).map((upkeepChoice) =>
        total({ upkeep: amt(costs), upkeepChoice }),
      );
      expect(total({ upkeep: amt(costs) })).toBe(Math.min(flat!, actual!));
    }
  });

  it('10 % for a building at most ten years old at the start of the year', () => {
    expect(upkeep({ built: 2016 })).toEqual([chf(-2_400), chf(-3_200)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-4_800), chf(-6_400)]);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the gross rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debtInterest: amt(90_000), debts: amt(2_000_000) } }),
    );
    expect(line(r, '550')).toBe(chf(-74_100));
    expect(line(r, '550', 'ifd')).toBe(chf(-82_100));
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<BaselCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    // 2025 has another rate, 3.5 % for the canton: never taken from 2026.
    expect(none(household({}, { taxYear: 2025 }))).toBe(HOME_REFUSED.year.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toContain(
      HOME_REFUSED.partYear.en,
    );
  });

  it('is a floor while the Steuerwert is missing', () => {
    const r = rules.computeReturn(household({ taxValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/its rental value \(Eigenmietwert\)/);
    expect(line(r, '479')).toBeUndefined();
  });
});

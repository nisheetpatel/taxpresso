// The home its owners live in, in Neuchâtel (src/home.ts): the guide's own example
// (ne-2025-guide-instructions-generales-pp p. 28: an estimation cadastrale of 600,000, a valeur
// locative of 20,800, 4,160 of flat upkeep, 16,640 net), the scale's slices, the upkeep's maximums, and
// what is refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  NE_TURNS_TEN,
  rentalValueOf,
  rules,
  type NeTaxResult,
  type NeuchatelCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in the town of Neuchâtel who owns the house they live in, built in 1994. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<NeuchatelCantonal>> = {},
): HouseholdInput<NeuchatelCantonal> => ({
  taxYear: 2026,
  commune: 6458,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(92_000), socialContributions: amt(5_888), pensionFund: amt(4_600) },
      ],
      commuteMode: { by: 'bike' },
    },
  ],
  household: { debts: amt(300_000), debtInterest: amt(4_500) },
  movable: [{ owner: 'p1', value: amt(50_000), income: amt(400) }],
  ...(home
    ? { home: { kind: 'house', owner: 'p1', built: 1994, taxValue: amt(600_000), ...home } }
    : {}),
  ...more,
});
const sumOf = (r: NeTaxResult, codes: string[], tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.filter((i) => codes.includes(i.code)).reduce((s, i) => s + i.amount, 0);
const upkeepOf = (r: NeTaxResult) => [
  sumOf(r, ['4.1-entretien']),
  sumOf(r, ['4.1-entretien'], 'ifd'),
];

describe('the valeur locative, slice by slice (RELCdir art. 12)', () => {
  it.each([
    [0, 0],
    [200_000, 7_000], // the guide for departures p. 6: 3.5 %
    [500_000, 17_500],
    [600_000, 20_800], // the guide p. 28, and the one for departures p. 3
    [1_000_000, 34_000],
    [1_500_000, 47_500],
    [2_000_000, 56_500],
    [3_000_000, 64_500],
  ])('%i gives %i', (estimation, rental) => {
    expect(rentalValueOf(chf(estimation))).toBe(chf(rental));
  });
});

describe('the home of the guide’s example', () => {
  const r = rules.computeReturn(household());

  it('its lines, the same in both taxes', () => {
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(sumOf(r, ['4.1'], tax)).toBe(chf(20_800));
      expect(sumOf(r, ['4.1-entretien'], tax)).toBe(chf(-4_160));
      expect(sumOf(r, ['6.2'], tax)).toBe(chf(-4_500));
    }
    expect(r.icc?.wealth.items.find((i) => i.code === '4.1')?.amount).toBe(chf(600_000));
    // 600,000 + 50,000 - 300,000.
    expect(r.icc?.wealth.netWealth.amount).toBe(chf(350_000));
    // No property tax for the home its owners live in (LCdir art. 112a).
    expect(r.home?.propertyTax).toBeUndefined();
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 20,800 - 4,160 - 4,500 = 12,140; 600,000 - 300,000 = 300,000.
    const like = rules.computeReturn(
      household(null, { household: { otherIncome: amt(12_140), otherAssets: amt(300_000) } }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like.ifd?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
    expect(r.total).toBeGreaterThan(0);
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => upkeepOf(rules.computeReturn(household(home)));

  it('the actual costs when they are higher', () => {
    expect(upkeep({ upkeep: amt(6_000) })).toEqual([chf(-6_000), chf(-6_000)]);
    expect(upkeep({ upkeep: amt(3_000) })).toEqual([chf(-4_160), chf(-4_160)]);
  });

  it('10 % for a building at most ten years old at the end of the year (RELCdir art. 14)', () => {
    expect(upkeep({ built: 2017 })).toEqual([chf(-2_080), chf(-2_080)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-4_160), chf(-4_160)]);
    const rulesOf = (built: number) =>
      rules.computeReturn(household({ built })).unverifiedRules.map((t) => t.en);
    expect(rulesOf(2016)).toContain(NE_TURNS_TEN.en);
    expect(rulesOf(2015)).not.toContain(NE_TURNS_TEN.en);
  });

  it('at most 12,000 in the canton, without a maximum for the federal tax (guide 2026 p. 4)', () => {
    // 3,000,000 gives 64,500: 20 % is 12,900.
    expect(upkeep({ taxValue: amt(3_000_000) })).toEqual([chf(-12_000), chf(-12_900)]);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the rental value included, plus 50,000 (6.2)', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_000_000), debtInterest: amt(80_000) } }),
    );
    // 400 + 20,800 + 50,000.
    expect([sumOf(r, ['6.2']), sumOf(r, ['6.2'], 'ifd')]).toEqual([chf(-71_200), chf(-71_200)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<NeuchatelCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toContain(
      HOME_REFUSED.partYear.en,
    );
  });

  it('is a floor while the estimation cadastrale is missing', () => {
    const r = rules.computeReturn(household({ taxValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/estimation cadastrale/);
  });
});

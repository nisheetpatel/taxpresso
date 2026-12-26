// The home its owners live in, in Aargau (src/home.ts): a household worked out by hand from the
// guide's rules, the federal surcharge that isn't published, the limits, and what is refused.
// Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  AG_INTEREST_ABOVE,
  AG_SURCHARGE_OPEN,
  rules,
  type AargauCantonal,
  type AgTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** The single person of ./households.test.ts (H1, Aarau, 2026), who owns the flat they live in. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<AargauCantonal>> = {},
): HouseholdInput<AargauCantonal> => ({
  taxYear: 2026,
  commune: 'Aarau',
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
  household: { debts: amt(400_000), debtInterest: amt(6_000) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(80) }],
  cantonal: { church: { p1: 'catholic' } },
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 1990,
          taxValue: amt(600_000),
          rentalValue: amt(16_000),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: AgTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('a flat of its own in Aarau, 2026', () => {
  // H1's net income is 57,048. Eigenmietwert 16,000; built over ten years ago: 20 % = 3,200 off;
  // interest 6,000, under 80 + 16,000 + 50,000. 57,048 + 16,000 - 3,200 - 6,000 = 63,848.
  // Tarif A at 63,800: 3,491 + 700 x 9 % = 3,554.
  // Wealth: 600,000 + 40,000 - 400,000 - 130,000 = 110,000: 107,000 x 0.7 per mille = 74.90, and
  // 3,000 x 1 per mille = 3: 77.90.
  const r = rules.computeReturn(household());

  it('the lines and the taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(line(r, '6.1')).toBe(chf(16_000));
    expect(line(r, '6.5')).toBe(chf(-3_200));
    expect(line(r, '11')).toBe(chf(-6_000));
    expect(r.icc?.taxableIncome.amount).toBe(chf(63_848));
    expect(r.icc?.taxes.simpleIncome.amount).toBe(chf(3_554));
    expect(r.icc?.wealth.items.find((i) => i.code === '21')?.amount).toBe(chf(600_000));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(110_000));
    expect(r.icc?.taxes.simpleWealth.amount).toBe(chf(77.9));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 16,000 - 3,200 - 6,000 = 6,800; 600,000 - 400,000 = 200,000.
    const like = rules.computeReturn(
      household(null, {
        household: { otherIncome: amt(6_800), otherAssets: amt(200_000) },
      }),
    );
    expect(r.icc?.taxes.total.amount).toBe(like.icc?.taxes.total.amount);
    expect(r.ifd?.tax.amount).toBe(like.ifd?.tax.amount);
  });

  it('the federal tax is a floor: the surcharge for 2026 isn’t published', () => {
    expect(line(r, '6.1', 'ifd')).toBe(chf(16_000));
    expect(line(r, '6.5', 'ifd')).toBe(chf(-3_200));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en)).toEqual([AG_SURCHARGE_OPEN.en]);
    // Any surcharge makes the federal tax higher, never lower: with 2025's as an example.
    const more = rules.computeReturn(household({ rentalValue: amt(16_000 * 1.129) }));
    expect(more.ifd!.tax.amount).toBeGreaterThan(r.ifd!.tax.amount);
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [line(r, '6.5'), line(r, '6.5', 'ifd')];
  };

  it('10 % for a building at most ten years old at the start of the year, 20 % above', () => {
    expect(upkeep({ built: 2016 })).toEqual([chf(-1_600), chf(-1_600)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-3_200), chf(-3_200)]);
  });

  it('the actual costs when they are higher, for both taxes', () => {
    expect(upkeep({ upkeep: amt(9_000) })).toEqual([chf(-9_000), chf(-9_000)]);
    expect(upkeep({ upkeep: amt(3_000) })).toEqual([chf(-3_200), chf(-3_200)]);
  });

  it('costs above the flat deduction count again in the maximum burden (§ 56 Abs. 1)', () => {
    // 30,000 + 80 + 16,000 - 40,000 - the flat 3,800 = 2,280 of net income, and 36,800 of costs
    // above the flat 3,200: 39,080, of which 70 % is 27,356.
    const rich = (value: number, home: Partial<Home> = {}) =>
      rules.computeReturn(
        household(
          { upkeep: amt(40_000), taxValue: amt(value), ...home },
          { people: [{ id: 'p1', pensionAvs: amt(30_000) }], household: {} },
        ),
      ).icc!;
    // Below 27,356: no reduction, though it is far above 70 % of 2,280.
    const below = rich(4_000_000);
    expect(below.netIncome.amount).toBe(chf(2_280));
    expect(below.taxes.total.amount).toBeGreaterThan(chf(10_000));
    expect(below.taxes.maxBurden).toBeNull();
    // Above it: down to 27,356.
    const above = rich(10_000_000);
    expect(above.taxes.maxBurden).not.toBeNull();
    expect(above.taxes.total.amount).toBe(chf(27_356));
  });
});

describe('the mortgage', () => {
  it('interest up to the rental value and the other income from wealth, plus 50,000', () => {
    const at = (interest: number) =>
      rules.computeReturn(
        household({}, { household: { debts: amt(900_000), debtInterest: amt(interest) } }),
      );
    // 80 + 16,000 + 50,000 = 66,080.
    expect(line(at(66_080), '11')).toBe(chf(-66_080));
    expect(line(at(66_080), '11', 'ifd')).toBe(chf(-66_080));
    // Above it, how much the federal tax takes depends on the surcharge.
    const above = at(66_081);
    expect([above.icc, above.ifd, above.total]).toEqual([null, null, null]);
    expect(above.unsupported.map((t) => t.en)).toContain(AG_INTEREST_ABOVE.en);
  });
});

describe('what is refused, each with its reason', () => {
  it.each([
    ['finished this year', household({ built: 2026 }), HOME_REFUSED.newHome.en],
    ['the tax year 2025', { ...household(), taxYear: 2025 }, HOME_REFUSED.year.en],
    [
      'part of the year',
      { ...household(), period: { kind: 'arrival', date: '2026-05-01' } },
      HOME_REFUSED.partYear.en,
    ],
    ['part let', household({ refused: [HOME_OUTSIDE.part_let!] }), HOME_OUTSIDE.part_let!.en],
  ] as const)('%s', (_, input, reason) => {
    const r = rules.computeReturn(input);
    expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
    expect(r.unsupported.map((t) => t.en)).toContain(reason);
  });
});

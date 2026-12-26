// The home its owners live in, in Valais (src/home.ts): the rental value as its owner declares it, the
// flat upkeep of 20 % (10 % for a recent building), the impôt foncier of the commune, and what is
// refused. Worked out by hand from the guide and the law. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  rules,
  VS_RENTAL_VALUE,
  VS_TURNS_TEN,
  type ValaisCantonal,
  type VsTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in Sierre, 2026, who owns the flat they live in, built in 1994. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<ValaisCantonal>> = {},
): HouseholdInput<ValaisCantonal> => ({
  taxYear: 2026,
  commune: 6248,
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
  household: { debts: amt(200_000), debtInterest: amt(3_000) },
  movable: [{ owner: 'p1', value: amt(50_000), income: amt(400) }],
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 1994,
          taxValue: amt(260_000),
          rentalValue: amt(12_000),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: VsTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;
/** The lines of the home: the rental value and the upkeep, whatever their codes. */
const own = (r: VsTaxResult, tax: 'icc' | 'ifd' = 'icc') => [
  r.home?.[tax].rental?.amount,
  r.home?.[tax].upkeep?.amount,
];

describe('a flat in Sierre', () => {
  // The rental value 12,000 in full; 20 % of it = 2,400 of upkeep.
  const r = rules.computeReturn(household());

  it('its lines, the same in both taxes', () => {
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(own(r, tax)).toEqual([chf(12_000), chf(-2_400)]);
      expect(line(r, '1720', tax)).toBe(chf(-3_000));
    }
    expect(r.icc?.wealth.items.map((i) => [i.code, i.amount / 100])).toEqual([
      ['2920', 260_000],
      ['3200', 50_000],
      ['3800', -200_000],
      ['3900', -45_000],
    ]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(65_000));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 12,000 - 2,400 - 3,000 = 6,600; 260,000 - 200,000 = 60,000.
    const like = rules.computeReturn(
      household(null, { household: { otherIncome: amt(6_600), otherAssets: amt(60_000) } }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like.ifd?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
    expect(r.total).toBeGreaterThan(0);
  });

  it('says that no letter sets the rental value', () => {
    expect(r.unverifiedRules).toContainEqual(VS_RENTAL_VALUE);
  });

  it('the impôt foncier, 1 per mille and at least CHF 25, billed apart and not in the total', () => {
    expect(r.home?.propertyTax?.amount).toBe(chf(260));
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
    const small = rules.computeReturn(household({ taxValue: amt(18_000) }));
    expect(small.home?.propertyTax?.amount).toBe(chf(25));
    expect(small.home?.propertyTax?.how.fr).toMatch(/au moins CHF 25/);
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [own(r)[1], own(r, 'ifd')[1]];
  };

  it('the actual costs, the impôt foncier with them, when they save more', () => {
    expect(upkeep({ upkeep: amt(4_000) })).toEqual([chf(-4_260), chf(-4_260)]);
    expect(upkeep({ upkeep: amt(1_000) })).toEqual([chf(-2_400), chf(-2_400)]);
    // 2,200 + 260 = 2,460, above 2,400 only with it.
    expect(upkeep({ upkeep: amt(2_200) })).toEqual([chf(-2_460), chf(-2_460)]);
  });

  it('10 % for a building of at most ten years; one that turns ten is flagged', () => {
    expect(upkeep({ built: 2017 })).toEqual([chf(-1_200), chf(-1_200)]);
    expect(upkeep({ built: 2016 })).toEqual([chf(-1_200), chf(-1_200)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-2_400), chf(-2_400)]);
    const said = (built: number) => rules.computeReturn(household({ built })).unverifiedRules;
    expect(said(2016)).toContainEqual(VS_TURNS_TEN);
    expect(said(2015)).not.toContainEqual(VS_TURNS_TEN);
    expect(said(2017)).not.toContainEqual(VS_TURNS_TEN);
  });
});

describe('the limits', () => {
  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<ValaisCantonal>) => {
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

  it('is a floor while the rental value is missing', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/its rental value \(valeur locative\)/);
    expect(own(r)[0]).toBeUndefined();
  });
});

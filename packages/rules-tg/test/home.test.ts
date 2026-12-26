// The home its owners live in, in Thurgau (src/home.ts): the figures of the tax practice's worked
// examples (StP 55 Nr. 5: 14,400 of taxable rental value, 2,880 of flat upkeep in a full year; StP 23
// Nr. 1: 24,000 indexed at 102.7 %), the Liegenschaftensteuer, the limits, and what is refused.
// Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { PROPERTY_TAX, rules, type TgTaxResult, type ThurgauCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in Frauenfeld, 2026, who owns the house they live in, built in 1978. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<ThurgauCantonal>> = {},
): HouseholdInput<ThurgauCantonal> => ({
  taxYear: 2026,
  commune: 4566,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(92_000), socialContributions: amt(5_888), pensionFund: amt(4_600) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(1_200),
    },
  ],
  household: { healthPremiums: amt(4_200), debts: amt(300_000), debtInterest: amt(4_500) },
  movable: [{ owner: 'p1', value: amt(50_000), income: amt(400) }],
  ...(home
    ? {
        home: {
          kind: 'house',
          owner: 'p1',
          built: 1978,
          taxValue: amt(460_000),
          rentalValue: amt(24_000),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: TgTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;
const both = (r: TgTaxResult, code: string) => [line(r, code), line(r, code, 'ifd')];

describe('the home of the practice’s example (StP 55 Nr. 5, a full year)', () => {
  const r = rules.computeReturn(household());

  it('40 % less for the canton, 20 % less for the federal tax (StP 23 Nr. 1 ch. 3.4)', () => {
    expect(r.unsupported).toEqual([]);
    // 24,000: 14,400 and 19,200; flat, 20 % of each: 2,880 and 3,840.
    expect(both(r, 'eigenmietwert')).toEqual([chf(14_400), chf(19_200)]);
    expect(both(r, 'unterhalt-liegenschaft')).toEqual([chf(-2_880), chf(-3_840)]);
    expect(both(r, 'schuldzinsen')).toEqual([chf(-4_500), chf(-4_500)]);
    expect(r.home?.icc.letter).toBe(chf(24_000));
    expect(r.icc?.wealth.items.find((i) => i.code === 'v-liegenschaft')?.amount).toBe(chf(460_000));
    // 460,000 + 50,000 - 300,000 - 100,000.
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(110_000));
  });

  it('the indexed rental value of StP 23 Nr. 1: 24,648', () => {
    const indexed = rules.computeReturn(household({ rentalValue: amt(24_648) }));
    // 60 % is 14,788.80, 80 % is 19,718.40.
    expect(indexed.home?.icc.rental?.amount).toBeGreaterThanOrEqual(chf(14_788));
    expect(indexed.home?.icc.rental?.amount).toBeLessThanOrEqual(chf(14_789));
    expect(indexed.home?.ifd.rental?.amount).toBeGreaterThanOrEqual(chf(19_718));
    expect(indexed.home?.ifd.rental?.amount).toBeLessThanOrEqual(chf(19_719));
  });

  it('the same cantonal tax as someone with that income and wealth from elsewhere', () => {
    // 14,400 - 2,880 - 4,500 = 7,020; 460,000 - 300,000 = 160,000.
    const like = rules.computeReturn(
      household(null, {
        household: {
          healthPremiums: amt(4_200),
          otherIncome: amt(7_020),
          otherAssets: amt(160_000),
        },
      }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.icc?.taxes.total.amount).toBe(like.icc?.taxes.total.amount);
    // The federal tax takes 3,840 more: 19,200 - 3,840 against 14,400 - 2,880.
    expect(r.ifd!.taxableIncome.amount - like.ifd!.taxableIncome.amount).toBe(chf(3_840));
  });

  it('the Liegenschaftensteuer, billed apart and not in the total', () => {
    // 0.5 per mille of 460,000 = 230 (StG § 123 and § 124).
    expect(PROPERTY_TAX.value).toBe(5);
    expect(r.home?.propertyTax?.amount).toBe(chf(230));
    expect(r.home?.icc.propertyTax).toBeUndefined();
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) =>
    both(rules.computeReturn(household(home)), 'unterhalt-liegenschaft');

  it('the actual costs, the Liegenschaftensteuer with them, when they save more', () => {
    expect(upkeep({ upkeep: amt(5_000) })).toEqual([chf(-5_230), chf(-5_230)]);
    expect(upkeep({ upkeep: amt(2_000) })).toEqual([chf(-2_880), chf(-3_840)]);
  });

  it('takes one choice for both taxes, the one that gives less tax in all', () => {
    // 3,500 + 230 = 3,730: 850 more than the canton's flat rate, 110 less than the federal one.
    const r = rules.computeReturn(household({ upkeep: amt(3_500) }));
    expect(both(r, 'unterhalt-liegenschaft')).toEqual([chf(-3_730), chf(-3_730)]);
    const flat = rules.computeReturn(household());
    expect(r.total!).toBeLessThan(flat.total!);
  });

  it('10 % for a building at most ten years old at the end of the year (StV § 9)', () => {
    expect(upkeep({ built: 2017 })).toEqual([chf(-1_440), chf(-1_920)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-2_880), chf(-3_840)]);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, each tax’s own rental value, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_000_000), debtInterest: amt(80_000) } }),
    );
    expect(both(r, 'schuldzinsen')).toEqual([chf(-64_800), chf(-69_600)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<ThurgauCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toBe(
      HOME_REFUSED.partYear.en,
    );
  });

  it('is a floor while the valuation isn’t in', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined, taxValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/Liegenschaftensteuerrechnung/);
  });
});

// The home its owners live in, in Zug (src/home.ts): the home of the guide's sample return (Familie
// Muster-Beispiel, zg-2025-guide-wegleitung p. 17 to 19), the limits, and what is refused.
// Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ZgTaxResult, type ZugCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/**
 * The sample's couple and home: a Steuerwert of 600,000 (610), a mortgage of 550,000 (640) and its
 * interest of 13,750 (205). The guide's scheme (p. 29) gives the rental value: 5 % of the steuerliche
 * Verkehrswert of 800,000 (600,000 is 75 % of it), less 40 %: 24,000.
 */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<ZugCantonal>> = {},
): HouseholdInput<ZugCantonal> => ({
  taxYear: 2026,
  commune: 'Zug',
  civilStatus: 'married',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(130_000), socialContributions: amt(8_320), pensionFund: amt(4_799) },
      ],
      pillar3a: amt(7_258),
      commuteMode: { by: 'bike' },
    },
    { id: 'p2' },
  ],
  household: {
    healthPremiums: amt(12_000),
    otherAssets: amt(953_659),
    debts: amt(550_000),
    debtInterest: amt(13_750),
  },
  ...(home
    ? {
        home: {
          kind: 'house',
          owner: 'household',
          built: 1990,
          taxValue: amt(600_000),
          rentalValue: amt(24_000),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: ZgTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('the home of the guide’s sample return', () => {
  const r = rules.computeReturn(household());

  it('181 is 19,200 in both columns, 610 is 600,000 and 205 is 13,750, as printed', () => {
    expect(r.unsupported).toEqual([]);
    // 24,000 less 20 %, the building being older than ten years.
    expect([line(r, '181'), line(r, '181', 'ifd')]).toEqual([chf(19_200), chf(19_200)]);
    expect([line(r, '205'), line(r, '205', 'ifd')]).toEqual([chf(-13_750), chf(-13_750)]);
    const wealth = (code: string) => r.icc?.wealth.items.find((i) => i.code === code)?.amount;
    expect([wealth('610'), wealth('640')]).toEqual([chf(600_000), chf(-550_000)]);
    // 1,553,659 of assets less 550,000 (630, 660).
    expect(r.icc?.wealth.grossWealth.amount).toBe(chf(1_553_659));
    expect(r.icc?.wealth.netWealth.amount).toBe(chf(1_003_659));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 19,200 - 13,750 = 5,450; 953,659 + 600,000 - 550,000 = 1,003,659.
    const like = rules.computeReturn(
      household(null, {
        household: {
          healthPremiums: amt(12_000),
          otherIncome: amt(5_450),
          otherAssets: amt(1_003_659),
        },
        cantonal: { rent: amt(0) },
      }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like.ifd?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
    expect(r.total).toBeGreaterThan(0);
  });

  it('no renters’ deduction, and no question about a rent', () => {
    expect(line(r, '407')).toBeUndefined();
    expect(r.notCounted.map((t) => t.en).join(' ')).not.toMatch(/rent/i);
    const renter = rules.computeReturn(household(null));
    expect(renter.notCounted.map((t) => t.en).join(' ')).toMatch(/rent/i);
  });
});

describe('the upkeep', () => {
  const net = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [line(r, '181'), line(r, '181', 'ifd')];
  };

  it('the actual costs when they are above the flat rate', () => {
    expect(net({ upkeep: amt(4_000) })).toEqual([chf(19_200), chf(19_200)]);
    expect(net({ upkeep: amt(9_000) })).toEqual([chf(15_000), chf(15_000)]);
    // Above the rental value: the home’s income is below zero.
    expect(net({ upkeep: amt(30_000) })).toEqual([chf(-6_000), chf(-6_000)]);
  });

  it('10 % for a building up to ten years old on 1 January', () => {
    // The guide's "Baujahr 2015 und jünger" for 2025 is 2016 and younger for 2026.
    expect(net({ built: 2016 })).toEqual([chf(21_600), chf(21_600)]);
    expect(net({ built: 2015 })).toEqual([chf(19_200), chf(19_200)]);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the gross rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_500_000), debtInterest: amt(80_000) } }),
    );
    expect([line(r, '205'), line(r, '205', 'ifd')]).toEqual([chf(-74_000), chf(-74_000)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<ZugCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { taxYear: 2025 }))).toBe(HOME_REFUSED.year.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toContain(
      HOME_REFUSED.partYear.en,
    );
  });

  it('is a floor while the rental value is missing', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/its rental value \(Eigenmietwert\)/);
    expect(line(r, '181')).toBeUndefined();
  });
});

// The home its owners live in, in Fribourg (src/home.ts): the home of the canton's own filled-in
// questionnaire (fr-na-guide-estimation-immeubles p. 21: a valeur locative of 24,276 and a valeur
// fiscale of 498,000), the contribution immobilière, the limits, and what is refused. Synthetic
// people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { PROPERTY_TAX_2026 } from '../src/2026/property-tax.js';
import {
  communesFor,
  FR_TURNS_TEN,
  rules,
  type FribourgCantonal,
  type FrTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in Fribourg, 2026, who owns the house they live in, built in 1994. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<FribourgCantonal>> = {},
): HouseholdInput<FribourgCantonal> => ({
  taxYear: 2026,
  commune: 'Fribourg',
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
    ? {
        home: {
          kind: 'house',
          owner: 'p1',
          built: 1994,
          taxValue: amt(498_000),
          rentalValue: amt(24_276),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: FrTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('the home of the canton’s filled-in questionnaire', () => {
  // 20 % of 24,276 = 4,855.20, in whole francs 4,855. Interest 4,500, under 400 + 24,276 + 50,000.
  const r = rules.computeReturn(household());

  it('its lines, the same in both taxes', () => {
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(line(r, '3.310', tax)).toBe(chf(24_276));
      expect(line(r, '4.310', tax)).toBe(chf(-4_855));
      expect(line(r, '4.210', tax)).toBe(chf(-4_500));
      expect(r.home?.[tax].rental?.amount).toBe(chf(24_276));
      expect(r.home?.[tax].upkeep?.amount).toBe(chf(-4_855));
    }
    expect(r.icc?.wealth.items.find((i) => i.code === '3.310')?.amount).toBe(chf(498_000));
    // 498,000 + 50,000 - 300,000.
    expect(r.icc?.wealth.netWealth.amount).toBe(chf(248_000));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 24,276 - 4,855 - 4,500 = 14,921; 498,000 - 300,000 = 198,000.
    const like = rules.computeReturn(
      household(null, { household: { otherIncome: amt(14_921), otherAssets: amt(198_000) } }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like.ifd?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
    expect(r.total).toBeGreaterThan(0);
  });

  it('the contribution immobilière, billed apart and not in the total', () => {
    const rate = PROPERTY_TAX_2026.value['2196']!;
    expect(r.home?.propertyTax?.amount).toBe(Math.round((498_000 * rate) / 100_000) * 100);
    expect(r.home?.icc.propertyTax).toBeUndefined();
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

describe('the contribution immobilière of every commune', () => {
  it('at most 3 per mille (LICo art. 13)', () => {
    expect(Object.keys(PROPERTY_TAX_2026.value).map(Number)).toEqual(
      communesFor(2026).value.map((c) => c.bfs),
    );
    for (const v of Object.values(PROPERTY_TAX_2026.value)) {
      expect(v).toBeGreaterThan(0);
      expect(v).toBeLessThanOrEqual(300);
    }
    // Read off the report: Belmont-Broye 1.5, Surpierre 1.25, Romont 3.0.
    expect(['2053', '2044', '2096'].map((c) => PROPERTY_TAX_2026.value[c])).toEqual([
      150, 125, 300,
    ]);
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>, commune = 'Romont (FR)') => {
    const r = rules.computeReturn(household(home, { commune }));
    return [line(r, '4.310'), line(r, '4.310', 'ifd')];
  };

  it('the actual costs, the contribution immobilière with them, when they save more', () => {
    // Romont: 3 per mille of 498,000 = 1,494.
    expect(upkeep({ upkeep: amt(5_000) })).toEqual([chf(-6_494), chf(-6_494)]);
    expect(upkeep({ upkeep: amt(3_000) })).toEqual([chf(-4_855), chf(-4_855)]);
    // 3,600 + 1,494 = 5,094, above 4,855 only with it.
    expect(upkeep({ upkeep: amt(3_600) })).toEqual([chf(-5_094), chf(-5_094)]);
  });

  it('10 % for a building at most ten years old on 1 January; one that turns ten is flagged', () => {
    // 10 % of 24,276 = 2,427.60: 2,428.
    expect(upkeep({ built: 2017 })).toEqual([chf(-2_428), chf(-2_428)]);
    expect(upkeep({ built: 2016 })).toEqual([chf(-2_428), chf(-2_428)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-4_855), chf(-4_855)]);
    const rulesOf = (built: number) =>
      rules.computeReturn(household({ built })).unverifiedRules.map((t) => t.en);
    expect(rulesOf(2016)).toContain(FR_TURNS_TEN.en);
    expect(rulesOf(2015)).not.toContain(FR_TURNS_TEN.en);
    expect(rulesOf(2017)).not.toContain(FR_TURNS_TEN.en);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_000_000), debtInterest: amt(80_000) } }),
    );
    expect([line(r, '4.210'), line(r, '4.210', 'ifd')]).toEqual([chf(-74_676), chf(-74_676)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<FribourgCantonal>) => {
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

  it('is a floor while the valeur locative is missing', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/its rental value \(valeur locative\)/);
    expect(line(r, '3.310')).toBeUndefined();
  });
});

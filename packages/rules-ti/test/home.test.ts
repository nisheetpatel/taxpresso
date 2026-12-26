// The home its owners live in, in Ticino (src/home.ts): the guide's own examples (90 % of an income
// value of 13,041 is 11,737, p. 18; the most interest that counts, p. 27), the imposta immobiliare,
// the upkeep, and what is refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  rules,
  TI_RULE_OF_THUMB,
  TI_TURNS_TEN,
  type TicinoCantonal,
  type TiTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in Lugano, 2026, who owns the flat they live in, built in 1994. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<TicinoCantonal>> = {},
): HouseholdInput<TicinoCantonal> => ({
  taxYear: 2026,
  commune: 'LUGANO',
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
  cantonal: { workRate: { p1: 100 } },
  household: { debts: amt(200_000), debtInterest: amt(3_000) },
  movable: [{ owner: 'p1', value: amt(50_000), income: amt(400) }],
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 1994,
          taxValue: amt(260_000),
          rentalValue: amt(13_041),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: TiTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('the guide’s example (p. 18)', () => {
  // 90 % of 13,041 = 11,736.90: 11,737. 20 % of it = 2,347.40: 2,347.
  const r = rules.computeReturn(household());

  it('its lines, the same in both taxes', () => {
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(line(r, '5.1', tax)).toBe(chf(11_737));
      expect(line(r, '5.5', tax)).toBe(chf(-2_347));
      expect(line(r, '13.2', tax)).toBe(chf(-3_000));
      expect(r.home?.[tax].rental?.amount).toBe(chf(11_737));
      expect(r.home?.[tax].upkeep?.amount).toBe(chf(-2_347));
    }
    expect(r.home?.icc.rental?.how.en).toMatch(/^90\s% of the income value \(reddito\)/);
    expect(r.icc?.wealth.items.map((i) => i.code)).toEqual(['29.1', '30', '33.1']);
    expect(r.icc?.wealth.items.find((i) => i.code === '30')?.amount).toBe(chf(260_000));
    // 260,000 + 50,000 - 200,000.
    expect(r.icc?.wealth.netWealth.amount).toBe(chf(110_000));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 11,737 - 2,347 - 3,000 = 6,390; 260,000 - 200,000 = 60,000.
    const like = rules.computeReturn(
      household(null, { household: { otherIncome: amt(6_390), otherAssets: amt(60_000) } }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like.ifd?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
    expect(r.total).toBeGreaterThan(0);
  });

  it('says that the 90 % is a rule of thumb', () => {
    expect(r.unverifiedRules.map((t) => t.en)).toContain(TI_RULE_OF_THUMB.en);
  });

  it('the imposta immobiliare, 1 per mille, billed apart and not in the total', () => {
    expect(r.home?.propertyTax?.amount).toBe(chf(260));
    expect(r.home?.icc.propertyTax).toBeUndefined();
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

describe('the interest limit, the guide’s two examples (p. 27)', () => {
  // Income of securities 25,000 and rental value 19,000 (90 % of 21,111): 44,000 + 50,000 = 94,000.
  const interest = (paid: number) => {
    const r = rules.computeReturn(
      household(
        { rentalValue: amt(21_111) },
        {
          household: { debts: amt(2_000_000), debtInterest: amt(paid) },
          movable: [{ owner: 'p1', value: amt(900_000), income: amt(25_000) }],
        },
      ),
    );
    expect(line(r, '5.1')).toBe(chf(19_000));
    return [line(r, '13.2'), line(r, '13.2', 'ifd')];
  };

  it('all of 80,000, and 94,000 of 120,000', () => {
    expect(interest(80_000)).toEqual([chf(-80_000), chf(-80_000)]);
    expect(interest(120_000)).toEqual([chf(-94_000), chf(-94_000)]);
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [line(r, '5.5'), line(r, '5.5', 'ifd')];
  };

  it('the actual costs, the imposta immobiliare with them, when they save more', () => {
    expect(upkeep({ upkeep: amt(4_000) })).toEqual([chf(-4_260), chf(-4_260)]);
    expect(upkeep({ upkeep: amt(1_000) })).toEqual([chf(-2_347), chf(-2_347)]);
    // 2,200 + 260 = 2,460, above 2,347 only with it.
    expect(upkeep({ upkeep: amt(2_200) })).toEqual([chf(-2_460), chf(-2_460)]);
  });

  it('10 % for a building of up to ten years; one that turns ten is flagged', () => {
    // 10 % of 11,737 = 1,173.70: 1,174.
    expect(upkeep({ built: 2017 })).toEqual([chf(-1_174), chf(-1_174)]);
    expect(upkeep({ built: 2016 })).toEqual([chf(-1_174), chf(-1_174)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-2_347), chf(-2_347)]);
    const rulesOf = (built: number) =>
      rules.computeReturn(household({ built })).unverifiedRules.map((t) => t.en);
    expect(rulesOf(2016)).toContain(TI_TURNS_TEN.en);
    expect(rulesOf(2015)).not.toContain(TI_TURNS_TEN.en);
    expect(rulesOf(2017)).not.toContain(TI_TURNS_TEN.en);
  });
});

describe('the limits', () => {
  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<TicinoCantonal>) => {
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

  it('is a floor while the income value is missing', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/its rental value \(valore locativo\)/);
    expect(line(r, '5.1')).toBeUndefined();
  });
});

// The home its owners live in, in Jura (src/home.ts): its line on the return, the taxe immobilière,
// the upkeep, the limits, and what is refused. No worked example with a home is in the Jura
// documents: the amounts are worked out by hand from the guide, the ordinance and the law. Synthetic
// people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { communesFor, JU_TURNS_TEN, rules, type JuraCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;
type Result = ReturnType<typeof rules.computeReturn>;

/** A single person in Delémont, 2026, who owns the house they live in, built in 1994. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<JuraCantonal>> = {},
): HouseholdInput<JuraCantonal> => ({
  taxYear: 2026,
  commune: 'Delémont',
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
  cantonal: { workRate: { p1: 100 }, church: { p1: 'none' } },
  ...(home
    ? {
        home: {
          kind: 'house',
          owner: 'p1',
          built: 1994,
          taxValue: amt(420_000),
          rentalValue: amt(12_600),
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: Result, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('a house in Delémont, 2026', () => {
  // 20 % of 12,600 = 2,520: line 300 is 10,080. Interest 4,500, under 400 + 12,600 + 50,000.
  const r = rules.computeReturn(household());

  it('its lines, the same in both taxes', () => {
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(line(r, '300', tax)).toBe(chf(10_080));
      expect(line(r, '310', tax)).toBeUndefined();
      expect(line(r, '530', tax)).toBe(chf(-4_500));
      expect(r.home?.[tax].rental?.amount).toBe(chf(12_600));
      expect(r.home?.[tax].upkeep?.amount).toBe(chf(-2_520));
    }
    expect(r.icc?.wealth.items.find((i) => i.code === '700')?.amount).toBe(chf(420_000));
    expect(r.icc?.wealth.items.find((i) => i.code === '800')?.amount).toBe(chf(-300_000));
    // 420,000 + 50,000 - 300,000.
    expect(r.icc?.wealth.netWealth.amount).toBe(chf(170_000));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 10,080 - 4,500 = 5,580; 420,000 - 300,000 = 120,000.
    const like = rules.computeReturn(
      household(null, { household: { otherIncome: amt(5_580), otherAssets: amt(120_000) } }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like.ifd?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
    expect(r.total).toBeGreaterThan(0);
  });

  it('the taxe immobilière, billed apart and not in the total', () => {
    // Delémont: 1.5 per mille of 420,000, no debt deducted.
    expect(r.home?.propertyTax?.amount).toBe(chf(630));
    expect(r.home?.icc.propertyTax).toBeUndefined();
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

it('the taxe immobilière of every commune is within the law’s 0.5 to 1.8 per mille', () => {
  for (const c of communesFor(2026).value.communes) {
    expect(c.propertyTax, c.name).toBeGreaterThanOrEqual(50);
    expect(c.propertyTax, c.name).toBeLessThanOrEqual(180);
  }
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [r.home?.icc.upkeep?.amount, r.home?.ifd.upkeep?.amount];
  };

  it('the actual costs, the taxe immobilière with them, when they save more', () => {
    // 630 of property tax with them: 5,630; 2,130 is under the flat 2,520; 2,630 is above it only
    // with the property tax.
    const actual = (paid: number) => {
      const r = rules.computeReturn(household({ upkeep: amt(paid) }));
      return [line(r, '300'), line(r, '300', 'ifd')];
    };
    expect(actual(5_000)).toEqual([chf(12_600 - 5_630), chf(12_600 - 5_630)]);
    expect(actual(1_500)).toEqual([chf(10_080), chf(10_080)]);
    expect(actual(2_000)).toEqual([chf(12_600 - 2_630), chf(12_600 - 2_630)]);
  });

  it('costs above the rental value go to line 310, and come off the income', () => {
    const r = rules.computeReturn(household({ upkeep: amt(20_000) }));
    for (const tax of ['icc', 'ifd'] as const) {
      expect(line(r, '300', tax)).toBeUndefined();
      expect(line(r, '310', tax)).toBe(chf(12_600 - 20_630));
    }
  });

  it('10 % for a building at most ten years old on 1 January; one that turns ten is flagged', () => {
    expect(upkeep({ built: 2017 })).toEqual([chf(-1_260), chf(-1_260)]);
    expect(upkeep({ built: 2016 })).toEqual([chf(-1_260), chf(-1_260)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-2_520), chf(-2_520)]);
    const said = (built: number) =>
      rules.computeReturn(household({ built })).unverifiedRules.map((t) => t.en);
    expect(said(2016)).toContain(JU_TURNS_TEN.en);
    expect(said(2015)).not.toContain(JU_TURNS_TEN.en);
    expect(said(2017)).not.toContain(JU_TURNS_TEN.en);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_000_000), debtInterest: amt(80_000) } }),
    );
    // 400 + 12,600 + 50,000.
    expect([line(r, '530'), line(r, '530', 'ifd')]).toEqual([chf(-63_000), chf(-63_000)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<JuraCantonal>) => {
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

  it('is a floor while the valeur locative is missing', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/its rental value \(valeur locative\)/);
    expect(line(r, '300')).toBeUndefined();
  });
});

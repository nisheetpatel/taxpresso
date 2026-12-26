// The home its owners live in, in Lucerne (src/home.ts): Formular L as the 2026 guide's own example
// fills it in (lu-2026-guide-wegleitung p. 18), the Mietwertansätze read off its tables (p. 56 and
// 57), the two taxes, the limits, and what is refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { RENTAL_GROUPS_2026 } from '../src/2026/rental-rates.js';
import {
  communesFor,
  formularL,
  rentalRate,
  rules,
  type LucerneCantonal,
  type LuTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in Luzern, 2026, who owns the flat they live in: built 2005, valued in 2023. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<LucerneCantonal>> = {},
): HouseholdInput<LucerneCantonal> => ({
  taxYear: 2026,
  commune: 'Luzern',
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(95_000), socialContributions: amt(6_080), pensionFund: amt(5_000) },
      ],
    },
  ],
  household: { healthPremiums: amt(4_200), debts: amt(300_000), debtInterest: amt(4_500) },
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 2005,
          taxValue: amt(596_871),
          rentalValue: amt(34_398),
          facts: { valued: 2023 },
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: LuTaxResult, code: string) => r.icc?.items.find((i) => i.code === code)?.amount;

describe('Formular L, with the figures of the guide’s example (p. 18)', () => {
  const r = rules.computeReturn(household());

  it('A 1 34,398, A 10 10,319, and 75 % of 596,871 = 447,653', () => {
    expect(r.unsupported).toEqual([]);
    expect(r.icc?.formularL).toEqual({
      notice: chf(34_398),
      valued: 2023,
      rate: 1000,
      current: chf(34_398),
      cut: chf(10_319),
    });
    expect(r.home?.value?.amount).toBe(chf(447_653));
    expect(r.icc?.wealth.items.find((i) => i.code === '420')?.amount).toBe(chf(447_653));
  });

  it('190: 34,398 - 10,319 = 24,079, less 20 % of it, 4,816 (4,815.80)', () => {
    expect(r.home?.icc.rental?.amount).toBe(chf(24_079));
    expect(r.home?.icc.upkeep?.amount).toBe(chf(-4_816));
    expect(r.home?.ifd.rental?.amount).toBe(chf(24_079));
    expect(r.home?.ifd.upkeep?.amount).toBe(chf(-4_816));
    expect(line(r, '190')).toBe(chf(19_263));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 19,263 - 4,500 = 14,763; 447,653 - 300,000 = 147,653.
    const like = rules.computeReturn(
      household(null, {
        household: {
          healthPremiums: amt(4_200),
          otherIncome: amt(14_763),
          otherAssets: amt(147_653),
        },
      }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
  });
});

describe('the Mietwertansatz (p. 56 and 57)', () => {
  it('by group, year of the valuation and year of the building', () => {
    // Group 1: 1997/1998 132.3 and 123.8; 2008 110.6, 111.3, 116.6; 2016 100.7, 100.7, 101.4.
    expect([rentalRate(1, 1998, 1985), rentalRate(1, 1997, 1995)]).toEqual([1323, 1238]);
    expect([1980, 2000, 2008].map((b) => rentalRate(1, 2008, b))).toEqual([1106, 1113, 1166]);
    expect([1991, 1992, 2015].map((b) => rentalRate(1, 2016, b))).toEqual([1007, 1007, 1014]);
    // Group 11 (Meggen): 2003 121.2 and 120.0. Valued before 1997: the first row (p. 57).
    expect([rentalRate(11, 2003, 1991), rentalRate(11, 2003, 2002)]).toEqual([1212, 1200]);
    expect(rentalRate(8, 1988, 1970)).toBe(1334);
    expect(rentalRate(8, 2017, 1970)).toBe(1000);
    expect(rentalRate(8, 2005, 2010)).toBeNull();
  });

  it('every commune of the rate table has its group', () => {
    expect(Object.keys(RENTAL_GROUPS_2026.value)).toEqual(
      communesFor(2026).value.map((c) => c.name),
    );
    const g = RENTAL_GROUPS_2026.value;
    expect([g.Luzern, g.Kriens, g.Emmen, g.Udligenswil, g.Sempach, g.Weggis]).toEqual([
      1, 2, 3, 4, 6, 10,
    ]);
  });

  it('multiplies the notice’s Mietwert, then the 30 %', () => {
    // Kriens (group 2), valued in 2010, built in 1985: 106.3 %. 18,000 x 1.063 = 19,134; 30 % of it
    // 5,740 (5,740.20); 13,394 left; 20 %: 2,679 (2,678.80).
    const home = { built: 1985, rentalValue: amt(18_000), facts: { valued: 2010 } };
    const r = rules.computeReturn(household(home, { commune: 'Kriens' }));
    expect(r.icc?.formularL).toMatchObject({ current: chf(19_134), cut: chf(5_740), rate: 1063 });
    expect(line(r, '190')).toBe(chf(13_394 - 2_679));
  });

  it('says when a former commune of its own group is involved (Honau, now Root)', () => {
    const root = (valued: number) =>
      rules
        .computeReturn(household({ facts: { valued } }, { commune: 'Root' }))
        .unverifiedRules.map((t) => t.en)
        .join(' ');
    // 2005, built 2005: group 3 120.1, group 5 118.6. 2015: 102.8 both.
    expect(root(2005)).toMatch(/Honau/);
    expect(root(2015)).not.toMatch(/Honau/);
    expect(root(2023)).not.toMatch(/Honau/);
  });
});

describe('the upkeep', () => {
  it('10 % for a building finished in 2016 or later, in both taxes', () => {
    const r = rules.computeReturn(household({ built: 2016 }));
    expect([r.home?.icc.upkeep?.amount, r.home?.ifd.upkeep?.amount]).toEqual([
      chf(-2_408),
      chf(-2_408),
    ]);
    const old = rules.computeReturn(household({ built: 2015 }));
    expect(old.home?.icc.upkeep?.amount).toBe(chf(-4_816));
  });

  it('the actual costs when they are higher; Lucerne levies no property tax', () => {
    const r = rules.computeReturn(household({ upkeep: amt(7_000) }));
    expect(line(r, '190')).toBe(chf(17_079));
    expect(r.home?.propertyTax).toBeUndefined();
    const less = rules.computeReturn(household({ upkeep: amt(3_000) }));
    expect(line(less, '190')).toBe(chf(19_263));
  });

  it('can make 190 a loss, which the total takes', () => {
    const r = rules.computeReturn(household({ upkeep: amt(40_000) }));
    expect(line(r, '190')).toBe(chf(-15_921));
    expect(r.icc?.grossIncome.amount).toBe(chf(95_000 - 11_080 - 15_921));
  });

  it('is the same in both taxes at any value', () => {
    for (const rental of [9_001, 13_337, 21_215, 33_333, 87_654]) {
      for (const built of [1960, 2016, 2020]) {
        const h = rules.computeReturn(household({ built, rentalValue: amt(rental) })).home!;
        expect(h.icc.upkeep?.amount).toBe(h.ifd.upkeep?.amount);
        expect(h.icc.rental?.amount).toBe(h.ifd.rental?.amount);
      }
    }
  });
});

describe('the limits', () => {
  it('interest up to the rental value taxed plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_000_000), debtInterest: amt(80_000) } }),
    );
    expect(line(r, '252')).toBe(chf(-74_079));
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<LucerneCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.usufruct!] }))).toBe(HOME_OUTSIDE.usufruct!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { taxYear: 2025 }))).toBe(HOME_REFUSED.year.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toBe(
      HOME_REFUSED.partYear.en,
    );
    expect(none(household({ built: 2010, facts: { valued: 2005 } }))).toMatch(
      /valued before it was built/,
    );
  });

  it('is a floor while the notice or its year isn’t in', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined, taxValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/Schatzungsanzeige/);
    expect(formularL({ kind: 'flat', owner: 'p1', built: 2005 }, 2026, 'Luzern')).toBeUndefined();
  });
});

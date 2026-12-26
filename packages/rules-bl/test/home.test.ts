// The home its owners live in, in Basel-Landschaft (src/home.ts): the return the canton filled in as
// an example (bl-2026-form-muster-steuererklaerung p. 3 to 5), the limits, and what is refused.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { BL_TURNS_TEN, rules, type BaselLandCantonal, type BlTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;
const LIESTAL = 'Liestal';

/** The example's home and mortgage; its other income, 115,986 (399), as one amount. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<BaselLandCantonal>> = {},
): HouseholdInput<BaselLandCantonal> => ({
  taxYear: 2026,
  commune: LIESTAL,
  civilStatus: 'single',
  people: [{ id: 'p1', employments: [] }],
  household: { otherIncome: amt(115_986), debts: amt(300_000), debtInterest: amt(9_000) },
  movable: [],
  cantonal: { church: { p1: 'none' } },
  ...(home
    ? {
        home: {
          kind: 'house',
          owner: 'p1',
          built: 1990,
          landValue: amt(13_000),
          taxValue: amt(200_000),
          rentalValue: amt(18_700),
          rentalValueFederal: amt(22_440),
          mortgage: { debts: amt(300_000), debtInterest: amt(9_000) },
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: BlTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;
const wealth = (r: BlTaxResult, code: string) =>
  r.icc?.wealth.items.find((i) => i.code === code)?.amount;

describe('the canton’s own example, 2026', () => {
  const r = rules.computeReturn(household());

  it('the lines the example prints, in both columns', () => {
    expect(r.unsupported).toEqual([]);
    // 400: 18,700 and 22,440. 415: 25 % = 4,675 and 20 % = 4,488.
    expect([line(r, '400'), line(r, '400', 'ifd')]).toEqual([chf(18_700), chf(22_440)]);
    expect([line(r, '415'), line(r, '415', 'ifd')]).toEqual([chf(-4_675), chf(-4_488)]);
    // 499 = 115,986 + 400 - 415: 130,011 and 133,938.
    expect(r.icc?.grossIncome.amount).toBe(chf(130_011));
    expect(r.ifd?.grossIncome.amount).toBe(chf(133_938));
    // 550: 9,000 in both; nothing on 555.
    expect([line(r, '550'), line(r, '550', 'ifd')]).toEqual([chf(-9_000), chf(-9_000)]);
    expect([line(r, '555'), line(r, '555', 'ifd')]).toEqual([undefined, undefined]);
    expect([wealth(r, '831'), wealth(r, '841')]).toEqual([chf(13_000), chf(200_000)]);
    expect([wealth(r, '890'), wealth(r, '891')]).toEqual([chf(-300_000), undefined]);
    expect(r.icc?.wealth.taxableWealth.amount).toBe(0);
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 18,700 - 4,675 = 14,025 for the canton, 22,440 - 4,488 = 17,952 for the federal tax.
    const like = (more: number) =>
      rules.computeReturn(
        household(null, {
          household: {
            otherIncome: amt(115_986 + more - 9_000),
            otherAssets: amt(500_000),
          },
        }),
      );
    const own = rules.computeReturn(household({ landValue: amt(200_000), taxValue: amt(600_000) }));
    expect(own.icc?.taxableIncome.amount).toBe(like(14_025).icc?.taxableIncome.amount);
    expect(own.icc?.taxes.total.amount).toBe(like(14_025).icc?.taxes.total.amount);
    expect(own.ifd?.tax.amount).toBe(like(17_952).ifd?.tax.amount);
    expect(own.total).toBe((own.icc?.taxes.total.amount ?? 0) + (own.ifd?.tax.amount ?? 0));
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [line(r, '415'), line(r, '415', 'ifd')];
  };

  it('flat or actual, for each tax apart (bl-2026-wegleitung p. 22)', () => {
    expect(upkeep({ upkeep: amt(4_600) })).toEqual([chf(-4_675), chf(-4_600)]);
    expect(upkeep({ upkeep: amt(6_000) })).toEqual([chf(-6_000), chf(-6_000)]);
  });

  it('20 % and 10 % for a building of up to ten years', () => {
    // 18,700 x 20 % = 3,740; 22,440 x 10 % = 2,244.
    expect(upkeep({ built: 2017 })).toEqual([chf(-3_740), chf(-2_244)]);
    expect(upkeep({ built: 2015 })).toEqual([chf(-4_675), chf(-4_488)]);
  });

  it('built in 2016: the form’s date for the canton, the ordinance’s for the federal tax, and it says so', () => {
    expect(upkeep({ built: 2016 })).toEqual([chf(-4_675), chf(-2_244)]);
    const says = (built: number) =>
      rules
        .computeReturn(household({ built }))
        .unverifiedRules.some((t) => t.en === BL_TURNS_TEN.en);
    expect([2015, 2016, 2017].map(says)).toEqual([false, true, false]);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the gross rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household(
        { mortgage: { debts: amt(2_000_000), debtInterest: amt(60_000) } },
        { household: { debtInterest: amt(80_000), debts: amt(2_100_000) } },
      ),
    );
    // 18,700 + 50,000 = 68,700 and 72,440; the mortgage's 60,000 first, the rest on 555.
    expect([line(r, '550'), line(r, '555')]).toEqual([chf(-60_000), chf(-8_700)]);
    expect([line(r, '550', 'ifd'), line(r, '555', 'ifd')]).toEqual([chf(-60_000), chf(-12_440)]);
    expect([wealth(r, '890'), wealth(r, '891')]).toEqual([chf(-2_000_000), chf(-100_000)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<BaselLandCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { taxYear: 2025 }))).toBe(HOME_REFUSED.year.en);
    expect(
      none(household({}, { household: {}, period: { kind: 'arrival', date: '2026-04-01' } })),
    ).toBe(HOME_REFUSED.partYear.en);
  });

  it('is a floor while a value is missing, the land’s too', () => {
    for (const gap of [
      { rentalValueFederal: undefined },
      { landValue: undefined },
      { taxValue: undefined },
    ]) {
      const r = rules.computeReturn(household(gap));
      expect(r.complete).toBe(false);
      expect(r.incomplete.length).toBeGreaterThan(0);
    }
    // The user's own rough figure is for the land and the building together.
    const rough = household({
      landValue: undefined,
      taxValue: { value: chf(213_000), status: 'estimate' },
    });
    const r = rules.computeReturn(rough);
    expect(r.incomplete).toEqual([]);
    expect([wealth(r, '831'), wealth(r, '841')]).toEqual([undefined, chf(213_000)]);
  });
});

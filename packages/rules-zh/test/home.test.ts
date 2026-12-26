// The home its owners live in, in Zurich (src/home.ts): a household worked out by hand from the
// guide, the law and the tariffs, the upkeep's one choice for both taxes, the limit on the mortgage's
// interest, and what is refused. No worked example with a home is in the Zurich documents (the 2025
// and 2026 guides' couples own none, or leave during the year). Synthetic people only.
import { HOME_NOTE, HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, ZH_FEDERAL_FLAT, type ZurichCantonal, type ZhTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** H1 of households.test.ts (single, City of Zurich, 2026), who owns the flat they live in. */
const household = (
  home: Partial<Home> = {},
  more: Partial<HouseholdInput<ZurichCantonal>> = {},
): HouseholdInput<ZurichCantonal> => ({
  taxYear: 2026,
  commune: 261,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(90_000), socialContributions: amt(5_760), pensionFund: amt(5_400) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(800),
      mealDays: 200,
      pillar3a: amt(7_258),
    },
  ],
  household: { healthPremiums: amt(4_800), debts: amt(500_000), debtInterest: amt(6_250) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  home: {
    kind: 'flat',
    owner: 'p1',
    built: 1990,
    taxValue: amt(620_000),
    rentalValue: amt(18_000),
    ...home,
  },
  ...more,
});
const line = (r: ZhTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code);

describe('a flat of its own in the City of Zurich, 2026', () => {
  // Without the home (households.test.ts, H1): 199 = 79,040, 299 = 16,323 (federal 15,223).
  // The home: rental value 18,000, less the flat 20 %, 3,600: 14,400 (188). Mortgage 500,000 at
  // 1.25 %: 6,250 of interest (250), under 200 + 18,000 + 50,000 = 68,200.
  // 199 = 93,440; 299 = 22,573; 390 = 70,867, taken as 70,800. Basic tariff: 2,638 at 58,800, then
  // 12,000 x 8 % = 960: simple tax 3,598. Wealth 40,000 + 620,000 - 500,000 = 160,000: above the
  // free 81,000, 79,000 x 0.5 per mille = 39.50, taken as 39.
  // Staatssteuer 95 % of 3,637 = 3,455.15; Gemeindesteuer 119 % = 4,328.03, to 5 Rappen 4,328.05;
  // Personalsteuer 24: 7,807.20.
  // Federal: 63,817 + 14,400 - 6,250 = 71,967, taken as 71,900: 612 at 58,000, then 139 x 2.97 =
  // 412.83: 1,024.83, 1,024.80 to 5 Rappen.
  const r = rules.computeReturn(household());

  it('the lines of the return and of the property list', () => {
    expect(r.unsupported).toEqual([]);
    expect(line(r, '188')?.amount).toBe(chf(14_400));
    expect(line(r, '188')?.parts).toEqual([
      { code: '5701', amount: chf(18_000) },
      { code: '5721', amount: chf(18_000) },
      { code: '5731', amount: chf(3_600) },
      { code: '5751', amount: chf(14_400) },
      { code: '3953', amount: chf(14_400) },
    ]);
    expect(line(r, '250')?.amount).toBe(chf(-6_250));
    expect(r.icc?.wealth.items.find((i) => i.code === '421')?.amount).toBe(chf(620_000));
    expect(r.icc?.grossIncome.amount).toBe(chf(93_440));
    expect(r.icc?.taxableIncome.amount).toBe(chf(70_867));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(160_000));
  });

  it('the taxes', () => {
    expect(r.icc?.taxes.simpleIncome.amount).toBe(chf(3_598));
    expect(r.icc?.taxes.simpleWealth.amount).toBe(chf(39));
    expect(r.icc?.taxes.total.amount).toBe(chf(7_807.2));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(71_967));
    expect(r.ifd?.tax.amount).toBe(chf(1_024.8));
    expect(r.total).toBe(chf(8_832));
    expect(r.complete).toBe(true);
  });

  it('says how it was counted', () => {
    expect(r.home?.icc.rental?.amount).toBe(chf(18_000));
    expect(r.home?.propertyTax).toBeUndefined();
    expect(r.assumptions).toContainEqual(HOME_NOTE.oneChoice);
    expect(r.assumptions).toContainEqual(HOME_NOTE.noCosts);
    expect(r.unverifiedRules).not.toContainEqual(ZH_FEDERAL_FLAT);
  });

  it('says that only the value is new for 2026: an older home keeps its rental value', () => {
    // zh-2026-law-uebergangsregelung-eigenmietwert-631-321 (p. 1).
    const said = r.assumptions.map((t) => t.en).join(' ');
    expect(said).toMatch(/value for the wealth tax is the one your commune set for 2026/);
    expect(said).toMatch(/keeps the rental value \(Eigenmietwert\) it had/);
  });
});

describe('the upkeep: one choice for both taxes', () => {
  it('takes the actual costs once they are above the flat 20 %', () => {
    const r = rules.computeReturn(household({ upkeep: amt(5_000) }));
    expect(line(r, '188')?.amount).toBe(chf(13_000));
    expect(line(r, '188')?.parts?.[2]).toEqual({ code: '5741', amount: chf(5_000) });
    expect(line(r, '188', 'ifd')?.amount).toBe(chf(13_000));
    expect(r.limits.filter((l) => l.rule === 'home_upkeep')).toEqual([
      expect.objectContaining({
        tax: 'both',
        kind: 'choice',
        given: chf(5_000),
        limit: chf(3_600),
        counted: chf(5_000),
      }),
    ]);
  });

  it('a home built in 2016 or later: 10 % for the federal tax, said as an unverified rule', () => {
    // At most ten years old on 1 January 2026. Costs of 3,000 are under the flat 3,600 of the form,
    // so the flat rate is the choice, for the federal tax too: 1,800.
    const r = rules.computeReturn(household({ built: 2016, upkeep: amt(3_000) }));
    expect(line(r, '188')?.amount).toBe(chf(14_400));
    expect(line(r, '188', 'ifd')?.amount).toBe(chf(16_200));
    expect(r.unverifiedRules).toContainEqual(ZH_FEDERAL_FLAT);
    const older = rules.computeReturn(household({ built: 2015 }));
    expect(line(older, '188', 'ifd')?.amount).toBe(chf(14_400));
    expect(older.unverifiedRules).not.toContainEqual(ZH_FEDERAL_FLAT);
  });
});

describe('the mortgage’s interest', () => {
  it('up to the income from wealth, the gross rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debtInterest: amt(80_000), debts: amt(2_000_000) } }),
    );
    // 200 + 18,000 + 50,000 = 68,200, in both taxes.
    expect(line(r, '250')?.amount).toBe(chf(-68_200));
    expect(line(r, '250', 'ifd')?.amount).toBe(chf(-68_200));
  });
});

describe('what isn’t known or isn’t prepared', () => {
  it('the taxes are at least what is shown while a value is missing', () => {
    const r = rules.computeReturn(household({ taxValue: undefined, rentalValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete).toHaveLength(2);
    expect(line(r, '188')).toBeUndefined();
    expect(r.total).toBeGreaterThan(0);
  });

  it('refuses a year of arrival or departure, a home built this year, and another case', () => {
    const none = (h: HouseholdInput<ZurichCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported;
    };
    expect(none(household({}, { period: { kind: 'departure', date: '2026-05-31' } }))).toEqual([
      HOME_REFUSED.partYear,
    ]);
    expect(none(household({ built: 2026 }))).toEqual([HOME_REFUSED.newHome]);
    expect(none(household({ refused: [HOME_OUTSIDE.usufruct!] }))).toEqual([HOME_OUTSIDE.usufruct]);
    expect(none(household({}, { taxYear: 2025 }))).toEqual([HOME_REFUSED.year]);
  });
});

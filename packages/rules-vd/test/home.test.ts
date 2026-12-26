// The home its owners live in, in Vaud (src/home.ts): the rental value against the canton's own
// examples, a household worked out by hand from annex 07 and the return, the limits, and what is
// refused. Synthetic people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { PROPERTY_TAX_2026 } from '../src/2026/property-tax.js';
import { RENTAL_COEFFICIENTS_2026 } from '../src/2026/rental-coefficients.js';
import {
  baseRent,
  communesFor,
  rentalValueFigures,
  rules,
  type VaudCantonal,
  type VdTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

describe('the rental value, on annex 07', () => {
  // vd-2025-guide-propriete-immobiliere p. 20 to 22: 2025, index 130 %, before the commune's
  // coefficient. [m², year, base, after the age, indexed, 65 %].
  it.each([
    [200, 1960, 30_981, 28_193, 36_651, 23_823],
    [120, 1950, 21_232, 19_321, 25_117, 16_326],
    [100, 1960, 16_553, 15_063, 19_582, 12_728],
  ])('%i m² of %i: the guide’s own figures', (m2, year, base, aged, indexed, icc) => {
    expect(
      rentalValueFigures({ m2, year, grouped: false, commune: 100, index: 130 }),
    ).toMatchObject({ base, aged, indexed, icc });
  });

  it('150 m² of 1975: one franc above the guide, which prints 23,844.56 as 23,844', () => {
    const f = rentalValueFigures({ m2: 150, year: 1975, grouped: false, commune: 100, index: 130 });
    expect(f).toMatchObject({ base: 25_918, aged: 23_845, icc: 20_149 });
  });

  it('reads the row equal or just below, and 855 per 10 m² above 300', () => {
    // The guide's own: 133 m² counts as 130 (p. 13).
    expect(baseRent(133)).toBe(23_083);
    expect(baseRent(9)).toBeUndefined();
    expect([baseRent(300), baseRent(309), baseRent(310), baseRent(325)]).toEqual([
      39_424, 39_424, 40_279, 41_134,
    ]);
  });

  it('has a coefficient and a property tax for every commune of 2026', () => {
    const names = communesFor(2026).value.map((c) => c.name);
    expect(Object.keys(RENTAL_COEFFICIENTS_2026.value)).toEqual(names);
    expect(Object.keys(PROPERTY_TAX_2026.value)).toEqual(names);
    for (const n of names) {
      expect(RENTAL_COEFFICIENTS_2026.value[n]).toBeGreaterThanOrEqual(66);
      expect(RENTAL_COEFFICIENTS_2026.value[n]).toBeLessThanOrEqual(117);
      expect(PROPERTY_TAX_2026.value[n]).toBeLessThanOrEqual(1500);
    }
    // vd-2026-law-rvloc p. 6 to 10, read off the page.
    expect(RENTAL_COEFFICIENTS_2026.value).toMatchObject({
      Lausanne: 102,
      Gryon: 89,
      Hautemorges: 91,
      'Saint-Prex': 117,
      Bullet: 66,
      'Vully-les-Lacs': 80,
    });
  });
});

/** A single person in Lausanne, 2026, who owns the flat they live in: 85 m², built in 1990. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<VaudCantonal>> = {},
): HouseholdInput<VaudCantonal> => ({
  taxYear: 2026,
  commune: 'Lausanne',
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(90_000), socialContributions: amt(5_760), pensionFund: amt(5_400) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(800),
    },
  ],
  household: { healthPremiums: amt(4_800), debts: amt(500_000), debtInterest: amt(6_250) },
  movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  cantonal: { furnitureWithin: true },
  ...(home
    ? {
        home: {
          kind: 'flat',
          owner: 'p1',
          built: 1990,
          taxValue: amt(620_000),
          facts: { surface: 85, renovated: 'no' },
          ...home,
        },
      }
    : {}),
  ...more,
});
const line = (r: VdTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('a flat of its own in Lausanne, 2026', () => {
  // 85 m²: the row of 84, 13,919. Built 1990: x 0.96 = 13,362. Lausanne: x 1.02 = 13,629. A flat:
  // x 0.9 = 12,266. 2026: x 132 % = 16,191. Federal, 90 %: 14,572. Canton, 65 %: 10,524.
  // Upkeep: built over 20 years ago, 30 % of 10,524 = 3,157; federal 20 % of 14,572 = 2,914.
  // Interest 6,250, under 200 + 10,524 + 50,000.
  const r = rules.computeReturn(household());

  it('the lines of both taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(line(r, '500')).toBe(chf(10_524));
    expect(line(r, '540')).toBe(chf(-3_157));
    expect(line(r, '610')).toBe(chf(-6_250));
    expect(line(r, '500', 'ifd')).toBe(chf(14_572));
    expect(line(r, '540', 'ifd')).toBe(chf(-2_914));
    expect(r.icc?.wealth.items.find((i) => i.code === '500')?.amount).toBe(chf(620_000));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(160_000));
    // Annex 07's figure 10 in the box next to 660.
    expect(r.icc?.declared.rent?.amount).toBe(chf(10_524));
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 10,524 - 3,157 - 6,250 = 1,117 for the canton, 14,572 - 2,914 - 6,250 = 5,408 for the
    // federal tax; 620,000 - 500,000 = 120,000 of wealth. No rent for them; at this income the
    // housing deduction is nil anyway (20 % of the net income is above the rent counted).
    const like = (other: number) =>
      rules.computeReturn(
        household(null, {
          household: {
            healthPremiums: amt(4_800),
            otherIncome: amt(other),
            otherAssets: amt(120_000),
          },
          cantonal: { furnitureWithin: true, rent: amt(0) },
        }),
      );
    expect(line(r, '660')).toBeUndefined();
    expect(r.icc?.taxableIncome.amount).toBe(like(1_117).icc?.taxableIncome.amount);
    expect(r.icc?.taxes.total.amount).toBe(like(1_117).icc?.taxes.total.amount);
    expect(r.ifd?.taxableIncome.amount).toBe(like(5_408).ifd?.taxableIncome.amount);
    expect(r.ifd?.tax.amount).toBe(like(5_408).ifd?.tax.amount);
  });

  it('the property tax, billed apart: 1.5 per mille in Lausanne', () => {
    expect(PROPERTY_TAX_2026.value.Lausanne).toBe(1500);
    expect(r.home?.propertyTax?.amount).toBe(chf(930));
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });

  it('works out how it came to the rental value', () => {
    // Figures 1 to 10, with the year and the commune each coefficient comes from.
    expect(r.home?.icc.rental?.how.en.replace(/\s/g, ' ')).toBe(
      'Annex 07, figures 1 to 8: 85 m², CHF 13’919.00 x 0.96 (1990) = CHF 13’362.00; x 1.02 (Lausanne) = CHF 13’629.00; x 0.90 (grouped housing, habitat groupé) = CHF 12’266.00; x 132 % = CHF 16’191.00. 65 % of it (figure 10): CHF 10’524.00.',
    );
  });
});

describe('the rules of the annex', () => {
  const rental = (home: Partial<Home>, commune = 'Lausanne') =>
    rules.computeReturn(household(home, { commune })).home?.icc.rental?.amount;

  it('a detached house has no 10 % off, a terraced one does', () => {
    // 13,629 x 1.32 = 17,990; 65 %: 11,694 (11,693.5).
    const house = (type: string) =>
      rental({ kind: 'house', facts: { surface: 85, renovated: 'no', type } });
    expect(house('detached')).toBe(chf(11_694));
    expect(house('grouped')).toBe(chf(10_524));
  });

  it('a heavy renovation sets the building’s age: its coefficient and the flat upkeep of both taxes', () => {
    // 13,919 x 1.00 x 1.02 = 14,197; x 0.9 = 12,777; x 1.32 = 16,866; 65 %: 10,963 (10,962.9).
    // Built in 1990, renovated in 2015: 11 years old, so 20 % of 10,963 = 2,193 (never 30 %), and
    // for the federal tax 20 % of 15,179 (90 % of 16,866) = 3,036.
    const after = (renovatedYear: number) =>
      rules.computeReturn(household({ facts: { surface: 85, renovated: 'whole', renovatedYear } }));
    const r = after(2015);
    expect(line(r, '500')).toBe(chf(10_963));
    expect(line(r, '540')).toBe(chf(-2_193));
    expect(line(r, '540', 'ifd')).toBe(chf(-3_036));
    // Renovated ten years ago or less: 10 % for the federal tax too.
    const share = (x: VdTaxResult) =>
      Math.round((-100 * x.home!.ifd.upkeep!.amount) / x.home!.ifd.rental!.amount);
    expect([share(after(2015)), share(after(2016))]).toEqual([20, 10]);
    expect(r.unverifiedRules.map((t) => t.en).join(' ')).toMatch(/from the end of the works/);
  });

  it('the flat upkeep at 20 years for the canton, at ten for the federal tax', () => {
    const at = (built: number) => {
      const h = rules.computeReturn(household({ built })).home!;
      return [h.icc, h.ifd].map((t) => Math.round((-100 * t.upkeep!.amount) / t.rental!.amount));
    };
    expect(at(2005)).toEqual([30, 20]);
    expect(at(2006)).toEqual([20, 20]);
    expect(at(2015)).toEqual([20, 20]);
    expect(at(2016)).toEqual([20, 10]);
  });

  it('the actual costs, with the property tax among them', () => {
    // 3,000 + 930 = 3,930, above 3,157 and 2,914.
    const r = rules.computeReturn(household({ upkeep: amt(3_000) }));
    expect([line(r, '540'), line(r, '540', 'ifd')]).toEqual([chf(-3_930), chf(-3_930)]);
    expect(r.home?.icc.propertyTax).toBe(chf(930));
    // Under the flat rate it gives nothing.
    const flat = rules.computeReturn(household({ upkeep: amt(1_000) }));
    expect([line(flat, '540'), flat.home?.icc.propertyTax]).toEqual([chf(-3_157), undefined]);
  });

  it('the housing deduction: the rental value above 20 % of the net income', () => {
    const r = rules.computeReturn(
      household(
        {},
        {
          people: [{ id: 'p1', employments: [{ gross: amt(45_000) }] }],
          household: { debts: amt(300_000), debtInterest: amt(3_000) },
        },
      ),
    );
    const net = r.icc!.netIncome.amount;
    expect(line(r, '660')).toBe(-(chf(10_524) - Math.round(net / 500) * 100));
  });

  it('interest up to the income from wealth, the gross rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debtInterest: amt(80_000), debts: amt(2_000_000) } }),
    );
    expect(line(r, '610')).toBe(chf(-60_724));
    expect(line(r, '610', 'ifd')).toBe(chf(-64_772));
  });
});

describe('what isn’t prepared', () => {
  const none = (h: HouseholdInput<VaudCantonal>) => {
    const r = rules.computeReturn(h);
    expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
    return r.unsupported.map((t) => t.en).join(' ');
  };

  it('what the tables don’t give, and what is outside the simple case', () => {
    expect(none(household({ facts: { surface: 8, renovated: 'no' } }))).toMatch(/smaller than 10/);
    expect(
      none(
        household({ kind: 'house', facts: { surface: 200, renovated: 'no', type: 'exceptional' } }),
      ),
    ).toMatch(/manor house/);
    expect(none(household({ facts: { surface: 85, renovated: 'stages' } }))).toMatch(/in stages/);
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toBe(
      HOME_REFUSED.partYear.en,
    );
  });
});

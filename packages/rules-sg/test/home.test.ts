// The home its owners live in, in St. Gallen (src/home.ts): the figures of the guide's own example
// (sg-2025-guide-wegleitung p. 43, property 1: a tax value of 460,000, a rental value of 16,800 after
// the 30 %, a flat deduction of 3,360), the Grundsteuer, the limits, and what is refused. Synthetic
// people only.
import { HOME_OUTSIDE, HOME_REFUSED, type HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { PROPERTY_TAX_2026 } from '../src/2026/property-tax.js';
import {
  communesFor,
  rules,
  SG_FEDERAL_FLAT,
  type SgTaxResult,
  type StGallenCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Home = NonNullable<HouseholdInput['home']>;

/** A single person in St. Gallen, 2026, who owns the house they live in, built in 1978. */
const household = (
  home: Partial<Home> | null = {},
  more: Partial<HouseholdInput<StGallenCantonal>> = {},
): HouseholdInput<StGallenCantonal> => ({
  taxYear: 2026,
  commune: 'St. Gallen',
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
const line = (r: SgTaxResult, code: string, tax: 'icc' | 'ifd' = 'icc') =>
  r[tax]?.items.find((i) => i.code === code)?.amount;

describe('the guide’s own home (sg-2025-guide-wegleitung p. 43)', () => {
  // 24,000 less 30 % = 16,800; 20 % of it = 3,360. Interest 4,500, under 400 + 16,800 + 50,000.
  const r = rules.computeReturn(household());

  it('its lines, in both taxes', () => {
    expect(r.unsupported).toEqual([]);
    for (const tax of ['icc', 'ifd'] as const) {
      expect(line(r, '712', tax)).toBe(chf(16_800));
      expect(line(r, '716', tax)).toBe(chf(-3_360));
    }
    expect(line(r, '500')).toBe(chf(-4_500));
    expect(r.home?.icc.letter).toBe(chf(24_000));
    expect(r.icc?.wealth.items.find((i) => i.code === '710')?.amount).toBe(chf(460_000));
    // 460,000 + 50,000 - 300,000 - 75,000.
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(135_000));
    expect(r.unverifiedRules.map((t) => t.en)).not.toContain(SG_FEDERAL_FLAT.en);
  });

  it('the same taxes as someone with that income and wealth from elsewhere', () => {
    // 16,800 - 3,360 - 4,500 = 8,940; 460,000 - 300,000 = 160,000.
    const like = rules.computeReturn(
      household(null, {
        household: {
          healthPremiums: amt(4_200),
          otherIncome: amt(8_940),
          otherAssets: amt(160_000),
        },
      }),
    );
    expect(r.icc?.taxableIncome.amount).toBe(like.icc?.taxableIncome.amount);
    expect(r.total).toBe(like.total);
  });

  it('the Grundsteuer, billed apart and not in the total', () => {
    // St. Gallen: 0.8 per mille of 460,000 = 368 (sg-2026-communal-steuerfuesse p. 1).
    expect(r.home?.propertyTax?.amount).toBe(chf(368));
    expect(r.home?.icc.propertyTax).toBeUndefined();
    expect(r.total).toBe((r.icc?.taxes.total.amount ?? 0) + (r.ifd?.tax.amount ?? 0));
  });
});

describe('the upkeep', () => {
  const upkeep = (home: Partial<Home>) => {
    const r = rules.computeReturn(household(home));
    return [line(r, '716'), line(r, '716', 'ifd')];
  };

  it('the actual costs, the Grundsteuer with them, when they save more', () => {
    expect(upkeep({ upkeep: amt(5_000) })).toEqual([chf(-5_368), chf(-5_368)]);
    expect(upkeep({ upkeep: amt(2_000) })).toEqual([chf(-3_360), chf(-3_360)]);
    // 3,100 + 368 = 3,468, above 3,360 only with the Grundsteuer.
    expect(upkeep({ upkeep: amt(3_100) })).toEqual([chf(-3_468), chf(-3_468)]);
  });

  it('a building at most ten years old: 20 % for the canton, 10 % for the federal tax, said', () => {
    expect(upkeep({ built: 2016 })).toEqual([chf(-3_360), chf(-1_680)]);
    const r = rules.computeReturn(household({ built: 2016 }));
    expect(r.unverifiedRules.map((t) => t.en)).toContain(SG_FEDERAL_FLAT.en);
    expect(SG_FEDERAL_FLAT.en).toContain('St. Gallen’s form has one figure');
  });
});

describe('the Grundsteuer of every commune', () => {
  it('0.2 to 0.8 per mille (Art. 240)', () => {
    expect(Object.keys(PROPERTY_TAX_2026.value)).toEqual(
      communesFor(2026).value.map((c) => c.name),
    );
    for (const v of Object.values(PROPERTY_TAX_2026.value)) {
      expect(v).toBeGreaterThanOrEqual(2);
      expect(v).toBeLessThanOrEqual(8);
    }
    // Read off sg-2026-communal-steuerfuesse p. 1.
    expect(['Mörschwil', 'Goldach', 'Berg'].map((c) => PROPERTY_TAX_2026.value[c])).toEqual([
      2, 6, 3,
    ]);
  });
});

describe('the limits', () => {
  it('interest up to the income from wealth, the reduced rental value included, plus 50,000', () => {
    const r = rules.computeReturn(
      household({}, { household: { debts: amt(2_000_000), debtInterest: amt(80_000) } }),
    );
    expect([line(r, '500'), line(r, '500', 'ifd')]).toEqual([chf(-67_200), chf(-67_200)]);
  });

  it('what is outside the simple case has no tax, and says why', () => {
    const none = (h: HouseholdInput<StGallenCantonal>) => {
      const r = rules.computeReturn(h);
      expect([r.icc, r.ifd, r.total]).toEqual([null, null, null]);
      return r.unsupported.map((t) => t.en).join(' ');
    };
    expect(none(household({ refused: [HOME_OUTSIDE.several!] }))).toBe(HOME_OUTSIDE.several!.en);
    expect(none(household({ built: 2026 }))).toBe(HOME_REFUSED.newHome.en);
    expect(none(household({}, { taxYear: 2025 }))).toBe(HOME_REFUSED.year.en);
    expect(none(household({}, { period: { kind: 'arrival', date: '2026-04-01' } }))).toBe(
      HOME_REFUSED.partYear.en,
    );
  });

  it('is a floor while the notice isn’t in', () => {
    const r = rules.computeReturn(household({ rentalValue: undefined, taxValue: undefined }));
    expect(r.complete).toBe(false);
    expect(r.incomplete.map((t) => t.en).join(' ')).toMatch(/Verkehrswertschätzung/);
  });
});

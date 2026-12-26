// A business in the plans of a canton other than Geneva whose rules read one: its profit is income
// the tax is worked out on and part of what the 20 % of pillar 3a is taken of, and one outside the
// simple case shows no saving, with its reason. A made-up tax (10 %), so that the sums can be read;
// the real cantons are in extension/test/business-cantons.test.ts. Synthetic people only.
import { describe, expect, it } from 'vitest';
import {
  type CantonPlan,
  type HouseholdInput,
  notComputedWhy,
  pillar3aPlan,
} from '../src/index.js';

const CHF = (n: number) => n * 100;
const plan: CantonPlan = {
  computeReturn: (h) => {
    const refused = h.people.flatMap((p) => p.business?.refused ?? []);
    const sum = h.people.reduce(
      (n, p) =>
        n +
        (p.employments?.reduce((m, e) => m + e.gross.value, 0) ?? 0) +
        (p.selfEmploymentProfit?.value ?? 0) -
        (p.pillar3a?.value ?? 0),
      0,
    );
    return { made: refused.length ? null : Math.round(sum / 10), unsupported: refused } as never;
  },
  incomeTax: (r) => {
    const n = (r as unknown as { made: number | null }).made;
    return n === null ? undefined : { cantonalCentimes: n, federalCentimes: 0, totalCentimes: n };
  },
  defaultCommune: 261,
  sources: () => ['made-up tariff'],
  assumptions: { preview: 'zh_preview', communeDefault: 'zh_commune_default' },
  catchUp: { field: 'pillar3a' },
};
const household = (person: Partial<HouseholdInput['people'][number]>): HouseholdInput => ({
  canton: 'ZH',
  other: { plan },
  couple: false,
  children: 0,
  people: [{ person: 'p1', hasPensionFund: false, paidCentimes: 0, ...person }],
});

describe('a business in the plans of another canton', () => {
  it('gives the room and the saving of a business alone', () => {
    const r = pillar3aPlan(household({ businessCentimes: CHF(60_000) }));
    expect(r.people[0]!.roomCentimes).toBe(CHF(12_000));
    expect(r.saving!.totalCentimes).toBe(CHF(1_200));
    expect(r.assumptions).not.toContain('no_income_for_some');
  });

  it('counts a salary and a business together', () => {
    const r = pillar3aPlan(household({ netCentimes: CHF(10_000), businessCentimes: CHF(40_000) }));
    expect(r.people[0]!.roomCentimes).toBe(CHF(10_000));
  });

  it('has no room in a year of loss', () => {
    const r = pillar3aPlan(household({ businessCentimes: CHF(-5_000) }));
    expect(r.people[0]!.roomCentimes).toBe(0);
  });

  it('shows no saving when the business is refused, and says why', () => {
    const why = { en: 'VAT', fr: 'la TVA', de: 'die Mehrwertsteuer', it: 'l’IVA' };
    const h = household({ businessRefused: [why] });
    expect(pillar3aPlan(h).saving).toBeUndefined();
    expect(notComputedWhy(h)).toEqual([why]);
  });
});

// The tax on lump sums from the 2nd pillar and pillar 3a in Neuchâtel (src/capital.ts), by hand from
// the law (LCdir art. 42) and the canton's printed table of the base tax (ne-2025-tariff-revenu-pp).
// Every case of the federal calculator is in extension/test/capital-golden.test.ts. Synthetic people.
import type { CapitalInput, HouseholdInput, TaxResult } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { baseTax, neParamsFor, rules, type NeuchatelCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const benefit = (
  person: 'p1' | 'p2',
  pillar: 'pillar2' | 'pillar3a',
  francs: number,
): CapitalInput['benefits'][number] => ({
  person,
  pillar,
  amount: { value: chf(francs) },
  date: '2026-06-01',
  reason: 'retirement',
});
const taxed = (
  benefits: CapitalInput['benefits'],
  more: Partial<HouseholdInput<NeuchatelCantonal>> = {},
  capital: Partial<CapitalInput> = {},
): TaxResult =>
  rules.computeReturn({
    taxYear: 2026,
    commune: 6458,
    civilStatus: 'single',
    people: [{ id: 'p1' }],
    capital: { benefits, ...capital },
    ...more,
  });
const levies = (r: TaxResult) =>
  Object.fromEntries((r.capital?.icc?.steps ?? []).map((s) => [s.id, s.line.amount]));
const COUPLE = { civilStatus: 'married', people: [{ id: 'p1' }, { id: 'p2' }] } as const;

describe('a quarter of the scale’s rate', () => {
  it('for a single person: a quarter of the printed base tax', () => {
    // The table at 250,000, alone: 33,145.60. A quarter: 8,286.40; x 124 % = 10,275.14; x 65 % =
    // 5,386.16.
    const printed = baseTax(neParamsFor(2026).incomeScale.value, chf(250_000), false);
    expect(printed).toBe(chf(33_145.6));
    const r = taxed([benefit('p1', 'pillar2', 250_000)]);
    expect(levies(r)).toEqual({
      base: chf(8_286.4),
      cantonal: chf(10_275.15),
      communal: chf(5_386.15),
    });
  });

  it('never under 2.5 %', () => {
    // 50,000 x 2.5 % = 1,250; x 124 % = 1,550; x 65 % = 812.50.
    const r = taxed([benefit('p1', 'pillar3a', 50_000)]);
    expect(levies(r)).toEqual({
      base: chf(1_250),
      cantonal: chf(1_550),
      communal: chf(812.5),
    });
  });

  it('spouses’ lump sums are added up, at the rate of 52 % of the total', () => {
    const together = taxed(
      [benefit('p1', 'pillar2', 200_000), benefit('p2', 'pillar3a', 50_000)],
      COUPLE,
    );
    const one = taxed([benefit('p1', 'pillar2', 250_000)], COUPLE);
    expect(levies(together)).toEqual(levies(one));
    const printed = baseTax(neParamsFor(2026).incomeScale.value, chf(250_000), true);
    expect(Math.abs(levies(one).base! - printed / 4)).toBeLessThanOrEqual(2.5);
  });

  it('a single parent too, which is said; the children bring no rebate (art. 40c al. 4)', () => {
    const family: Partial<HouseholdInput<NeuchatelCantonal>> = {
      children: [{ custody: 'full', livesWithYou: true }],
      cantonal: { children: [{ band: 'under14' }] },
    };
    const parent = taxed([benefit('p1', 'pillar2', 250_000)], family);
    const couple = taxed([benefit('p1', 'pillar2', 250_000)], { ...COUPLE, ...family });
    expect(levies(parent)).toEqual(levies(taxed([benefit('p1', 'pillar2', 250_000)], COUPLE)));
    expect(levies(couple)).toEqual(levies(parent));
    const said = (r: typeof parent) => JSON.stringify([r.capital, r.unverifiedRules]);
    expect(said(parent)).toMatch(/names only married couples/);
    expect(said(couple)).not.toMatch(/names only married couples/);
  });
});

it('after a move within the canton, the documents don’t say which commune: not computed', () => {
  const r = taxed([benefit('p1', 'pillar2', 250_000)], {}, { moved: 'within_canton' });
  expect(r.capital?.icc ?? null).toBeNull();
  expect(r.unsupported.map((t) => t.en).join(' ')).toMatch(/don’t say whether the commune/);
});

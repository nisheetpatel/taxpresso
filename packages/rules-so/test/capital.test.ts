// The tax on lump sums from the 2nd pillar and pillar 3a in Solothurn (src/capital.ts), by hand from
// the law (StG § 47) and the 2026 tariff. Every case of the federal calculator is in
// extension/test/capital-golden.test.ts. Synthetic people only.
import type { CapitalInput, HouseholdInput, TaxResult } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type SolothurnCantonal } from '../src/index.js';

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
  more: Partial<HouseholdInput<SolothurnCantonal>> = {},
  capital: Partial<CapitalInput> = {},
): TaxResult =>
  rules.computeReturn({
    taxYear: 2026,
    commune: 2581,
    civilStatus: 'single',
    people: [{ id: 'p1' }],
    cantonal: { church: { p1: 'none' } },
    capital: { benefits, ...capital },
    ...more,
  });
const levies = (r: TaxResult) =>
  Object.fromEntries((r.capital?.icc?.steps ?? []).map((s) => [s.id, s.line.amount]));
const COUPLE: Partial<HouseholdInput<SolothurnCantonal>> = {
  civilStatus: 'married',
  people: [{ id: 'p1' }, { id: 'p2' }],
  cantonal: { church: { p1: 'none', p2: 'none' } },
};

describe('a quarter of the income tax (§ 47 Abs. 2)', () => {
  it('for someone alone', () => {
    // 8,428.50 up to 101,100, then 148,900 x 11.5 % = 17,123.50: 25,552. A quarter: 6,388; x 104 % =
    // 6,643.52; Olten x 108 % = 6,899.04.
    expect(levies(taxed([benefit('p1', 'pillar2', 250_000)]))).toEqual({
      base: chf(6_388),
      cantonal: chf(6_643.5),
      communal: chf(6_899.05),
    });
  });

  it('10.5 % of the whole from CHF 319,900: 2.625 % of 400,000', () => {
    expect(levies(taxed([benefit('p1', 'pillar3a', 400_000)])).base).toBe(chf(10_500));
  });

  it('spouses’ lump sums added up, at the rate of the total divided by 1.9', () => {
    // 250,000 / 1.9 = 131,578.95: 8,428.50 + 30,478.95 x 11.5 % = 11,933.58, 9.06952 %; x 250,000 =
    // 22,673.80; a quarter 5,668.45; x 104 % = 5,895.19; x 108 % = 6,121.93.
    const together = taxed(
      [benefit('p1', 'pillar2', 200_000), benefit('p2', 'pillar3a', 50_000)],
      COUPLE,
    );
    expect(levies(together)).toEqual({
      base: chf(5_668.45),
      cantonal: chf(5_895.2),
      communal: chf(6_121.95),
    });
    expect(levies(taxed([benefit('p1', 'pillar2', 250_000)], COUPLE))).toEqual(levies(together));
  });

  it('a parent who lives with a child too; the child brings no deduction', () => {
    const parent = taxed([benefit('p1', 'pillar2', 250_000)], {
      children: [{ custody: 'full', livesWithYou: true }],
      cantonal: { childAges: ['under14'], church: { p1: 'none', children: ['none'] } },
    });
    expect(levies(parent).base).toBe(chf(5_668.45));
  });

  it('with the church tax, shared as on the income (§ 249 Abs. 3)', () => {
    // He Catholic, she in no church, in Olten (18 %): half of 18 % of 5,668.45 = 510.16.
    const r = taxed([benefit('p1', 'pillar2', 250_000)], {
      ...COUPLE,
      cantonal: { church: { p1: 'catholic', p2: 'none' } },
    });
    expect(levies(r).church).toBe(chf(510.15));
  });
});

it('after a move within the canton, which commune taxes depends on the day it fell due: not computed', () => {
  const r = taxed([benefit('p1', 'pillar2', 250_000)], {}, { moved: 'within_canton' });
  expect(r.capital?.icc ?? null).toBeNull();
  expect(r.unsupported.map((t) => t.en).join(' ')).toMatch(/§ 249bis/);
});

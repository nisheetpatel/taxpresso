// Ticino's tax on lump sums from the 2nd pillar and pillar 3a (../src/capital.ts): the annuity table
// and the worked examples of the canton's circular (ti-na-circolare-3-2009-prestazioni-capitale),
// the 2 % and 3 % of LT art. 38 cpv. 2, and what is asked. Against the federal calculator:
// extension/test/capital-golden.test.ts. Everyone here is made up.
import type {
  CapitalBenefitInput,
  CapitalInput,
  HouseholdInput,
  TaxResult,
} from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  ANNUITY_PER_THOUSAND,
  annuityPerThousand,
  rules,
  tiLumpSumRate,
  tiParamsFor,
  type TicinoCantonal,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);

const benefit = (person: 'p1' | 'p2', francs: number): CapitalBenefitInput => ({
  person,
  pillar: 'pillar2',
  amount: { value: chf(francs) },
  date: '2026-03-31',
  reason: 'retirement',
});
const household = (
  benefits: CapitalBenefitInput[],
  annuitant?: CapitalInput['annuitant'],
  couple = false,
): HouseholdInput<TicinoCantonal> => ({
  taxYear: 2026,
  commune: 'BELLINZONA',
  civilStatus: couple ? 'married' : 'single',
  people: couple ? [{ id: 'p1' }, { id: 'p2' }] : [{ id: 'p1' }],
  capital: { benefits, ...(annuitant ? { annuitant } : {}) },
});
const compute = (h: HouseholdInput<TicinoCantonal>): TaxResult => rules.computeReturn(h);
const step = (r: TaxResult, id: string) => r.capital?.icc?.steps?.find((s) => s.id === id)?.line;

describe('the table of annuities (p. 15)', () => {
  it('has every age from 0 to 104, rising with it', () => {
    const t = ANNUITY_PER_THOUSAND.value;
    expect(t).toHaveLength(105);
    for (let i = 1; i < t.length; i++) {
      expect(t[i]![0], `men, ${i}`).toBeGreaterThan(t[i - 1]![0]);
      expect(t[i]![1], `women, ${i}`).toBeGreaterThan(t[i - 1]![1]);
    }
  });

  it('gives the figures of the circular’s examples (p. 6 to 8 and 11)', () => {
    expect(annuityPerThousand(60, 'men')).toBe(4378);
    expect(annuityPerThousand(51, 'men')).toBe(3566);
    expect(annuityPerThousand(44, 'women')).toBe(3085);
    expect(annuityPerThousand(48, 'men')).toBe(3377);
    expect(annuityPerThousand(55, 'men')).toBe(3874);
    expect(() => annuityPerThousand(105, 'men')).toThrow(/0 to 104/);
  });
});

describe('the rate (LT art. 38 cpv. 2)', () => {
  const { single } = tiParamsFor(2026).income;
  it('is the tariff’s at that annuity, to four decimals, between 2 and 3 %', () => {
    expect(tiLumpSumRate(single.value, chf(8_000))).toMatchObject({ own: 0, rate: 20_000 });
    const middle = tiLumpSumRate(single.value, chf(20_308));
    expect(middle.income).toBe(chf(20_300));
    expect(middle.rate).toBe(Math.round((middle.tax * 1_000_000) / middle.income));
    expect(middle.rate).toBeGreaterThan(20_000);
    expect(middle.rate).toBeLessThan(30_000);
    expect(tiLumpSumRate(single.value, chf(60_000)).rate).toBe(30_000);
  });
});

describe('a lump sum in Ticino', () => {
  it('becomes an annuity, then its rate applies to the whole lump sum (Example no. 1)', () => {
    const r = compute(household([benefit('p1', 450_000)], { p1: { age: 60, column: 'men' } }));
    expect(step(r, 'annuity')?.amount).toBe(chf(19_701));
    const { rate } = tiLumpSumRate(tiParamsFor(2026).income.single.value, chf(19_701));
    const base = step(r, 'base')!;
    expect(Math.abs(base.amount - (chf(450_000) * rate) / 1_000_000)).toBeLessThanOrEqual(3);
    // The cantonal coefficient is 100 %.
    expect(step(r, 'cantonal')?.amount).toBe(base.amount);
    expect(r.total).toBe(compute(household([])).total);
  });

  it('adds up the spouses’ annuities, each by their own age (Example no. 2): the 2 %', () => {
    const r = compute(
      household(
        [benefit('p1', 700_000), benefit('p2', 300_000)],
        { p1: { age: 51, column: 'men' }, p2: { age: 44, column: 'women' } },
        true,
      ),
    );
    expect(step(r, 'annuity')?.amount).toBe(chf(34_217));
    expect(step(r, 'base')?.amount).toBe(chf(20_000));
  });

  it('asks nothing when every age and both columns give the same rate, and says why not else', () => {
    const small = compute(household([benefit('p1', 20_000)]));
    expect(step(small, 'base')?.amount).toBe(chf(400));
    const large = compute(household([benefit('p1', 450_000)]));
    expect(large.capital?.icc).toBeNull();
    expect(large.capital?.ifd?.tax.amount).toBeGreaterThan(0);
    expect(large.unsupported.map((x) => x.en).join(' ')).toMatch(/Say how old you were/);
    const half = compute(household([benefit('p1', 450_000)], { p1: { age: 60 } }));
    expect(half.capital?.icc).toBeNull();
  });

  it('counts one age for a year’s lump sums, and says so when a birthday in between would change the rate', () => {
    const later = (francs: number): CapitalBenefitInput => ({
      ...benefit('p1', francs),
      date: '2026-09-30',
    });
    const who = { p1: { age: 60, column: 'men' as const } };
    const two = compute(household([benefit('p1', 250_000), later(200_000)], who));
    expect(step(two, 'annuity')?.amount).toBe(chf(19_701));
    expect(two.assumptions.map((x) => x.en).join(' ')).toMatch(/birthday/);
    const oneDay = compute(household([benefit('p1', 250_000), benefit('p1', 200_000)], who));
    const sameRate = compute(household([benefit('p1', 50_000), later(20_000)], who));
    for (const r of [oneDay, sameRate])
      expect(r.assumptions.map((x) => x.en).join(' ')).not.toMatch(/birthday/);
  });
});

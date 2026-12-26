// Valais's tax on lump sums from the 2nd pillar and pillar 3a (../src/capital.ts): the 2 % and 4 % of
// LF art. 33b al. 1, the canton's scale and the commune's own, the 2 % less of al. 4 and its limit in
// the canton's 2026 list, and what is asked. Against the federal calculator, 156 cases in three
// communes: extension/test/capital-golden.test.ts. Everyone here is made up.
import type {
  CapitalBenefitInput,
  CapitalInput,
  HouseholdInput,
  TaxResult,
} from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  incomeRate,
  rules,
  VS_LUMP_SUM_CUT,
  vsLumpSumRate,
  vsParamsFor,
  type ValaisCantonal,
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
  more: Partial<HouseholdInput<ValaisCantonal>> = {},
): HouseholdInput<ValaisCantonal> => ({
  taxYear: 2026,
  commune: 6248,
  civilStatus: 'single',
  people: [{ id: 'p1' }],
  capital: { benefits, ...(annuitant ? { annuitant } : {}) },
  ...more,
});
const COUPLE = {
  civilStatus: 'married' as const,
  people: [{ id: 'p1' as const }, { id: 'p2' as const }],
};
const MAN_65 = { p1: { age: 65, column: 'men' as const } };
const compute = (h: HouseholdInput<ValaisCantonal>): TaxResult => rules.computeReturn(h);
const line = (r: TaxResult, id: string) => r.capital?.icc?.steps?.find((s) => s.id === id)?.line;
const said = (list: { en: string }[]) => list.map((x) => x.en).join(' ');

describe('the rate (LF art. 33b al. 1)', () => {
  const { canton, communes } = vsParamsFor(2026).income;
  it('is the scale’s at the yearly annuity, in whole CHF 100, from 2 to 4 %', () => {
    expect(vsLumpSumRate(canton.value, chf(500)).rate).toBe(20_000);
    const middle = vsLumpSumRate(canton.value, chf(20_308));
    expect(middle.rate).toBe(incomeRate(canton.value, 20_300));
    expect(middle.rate).toBeGreaterThan(20_000);
    expect(middle.rate).toBeLessThan(40_000);
    expect(vsLumpSumRate(canton.value, chf(60_000)).rate).toBe(40_000);
  });

  it('is the commune’s own: its indexation, then its coefficient, then the 4 %', () => {
    const at = (index: number, coefficient: number, annuity = 20_308) =>
      vsLumpSumRate({ ...communes.value, index }, chf(annuity), coefficient).rate;
    expect(at(176, 110)).toBe(Math.round(at(176, 100) * 1.1));
    // The same coefficient, less indexed: a higher rate.
    expect(at(166, 110)).toBeGreaterThan(at(176, 110));
    // Never under 2 % times the coefficient; the coefficient never takes it over 4 %.
    expect(at(176, 110, 500)).toBe(22_000);
    expect(at(176, 140, 33_000)).toBe(40_000);
  });
});

describe('a lump sum in Valais', () => {
  it('becomes an annuity, whose rate applies to the whole lump sum', () => {
    const r = compute(household([benefit('p1', 400_000)], MAN_65));
    // 50.77 a year for CHF 1,000 at 65 (the federal table).
    expect(line(r, 'annuity')?.amount).toBe(chf(20_308));
    const { rate } = vsLumpSumRate(vsParamsFor(2026).income.canton.value, chf(20_308));
    expect(Math.abs(line(r, 'cantonal')!.amount - (chf(400_000) * rate) / 1_000_000)).toBeLessThan(
      3,
    );
    expect(r.capital!.icc!.tax.amount).toBe(
      line(r, 'cantonal')!.amount + line(r, 'communal')!.amount,
    );
    expect(r.total).toBe(compute(household([])).total);
  });

  it('adds up the spouses’ annuities, each by their own age and column', () => {
    const r = compute(
      household(
        [benefit('p1', 400_000), benefit('p2', 100_000)],
        { p1: { age: 65, column: 'men' }, p2: { age: 60, column: 'women' } },
        COUPLE,
      ),
    );
    expect(line(r, 'annuity')?.amount).toBe(chf(20_308 + 4_084));
  });

  it('is 2 % lower for a couple and for a parent with their children, at most CHF 2,450', () => {
    const alone = compute(household([benefit('p1', 200_000)], MAN_65));
    const couple = compute(household([benefit('p1', 200_000)], MAN_65, COUPLE));
    const full = line(alone, 'communal')!.amount;
    expect(line(couple, 'communal')!.amount).toBe(full - Math.round((full * 0.02) / 5) * 5);
    const child = (custody: 'full' | 'shared', childSupport?: 'none' | 'receives') =>
      compute(
        household([benefit('p1', 200_000)], MAN_65, {
          children: [{ custody, livesWithYou: true }],
          ...(childSupport ? { childSupport } : {}),
          cantonal: { children: [{ band: 'from6', under14: true }] },
        }),
      );
    expect(line(child('full'), 'communal')!.amount).toBe(line(couple, 'communal')!.amount);
    expect(line(child('shared', 'receives'), 'communal')!.amount).toBe(
      line(couple, 'communal')!.amount,
    );
    // Shared equally: the documents don't say, so it is left out and said.
    const shared = child('shared', 'none');
    expect(line(shared, 'communal')!.amount).toBe(full);
    expect(said(shared.notCounted)).toMatch(/shared custody and no child support/);
    const large = compute(household([benefit('p1', 5_000_000)], MAN_65, COUPLE));
    expect(line(large, 'cantonal')!.amount).toBe(chf(200_000) - VS_LUMP_SUM_CUT.value.max);
  });

  it('has the church tax of the communes that levy one: half for one member of a couple', () => {
    const at = (church: ValaisCantonal['church'], commune = 6266) =>
      compute(
        household([benefit('p1', 200_000)], MAN_65, { ...COUPLE, commune, cantonal: { church } }),
      );
    const both = at({ p1: 'catholic', p2: 'catholic' });
    expect(line(both, 'church')!.amount).toBeCloseTo(line(both, 'communal')!.amount * 0.03, -1);
    const one = line(at({ p1: 'catholic', p2: 'none' }), 'church')!.amount;
    expect(Math.abs(one * 2 - line(both, 'church')!.amount)).toBeLessThanOrEqual(5);
    expect(line(at({ p1: 'none', p2: 'none' }), 'church')).toBeUndefined();
    expect(line(at({ p1: 'catholic', p2: 'catholic' }, 6248), 'church')).toBeUndefined();
  });

  it('asks nothing when every age and both columns give the same rate, and says why not else', () => {
    const small = compute(household([benefit('p1', 15_000)]));
    expect(line(small, 'cantonal')?.amount).toBe(chf(300));
    const large = compute(household([benefit('p1', 400_000)]));
    expect(large.capital?.icc).toBeNull();
    expect(large.capital?.ifd?.tax.amount).toBeGreaterThan(0);
    expect(said(large.unsupported)).toMatch(/Say how old you were/);
    const half = compute(household([benefit('p1', 400_000)], { p1: { age: 65 } }));
    expect(half.capital?.icc).toBeNull();
  });

  it('counts one age for a year’s lump sums, and says so when a birthday would change the rate', () => {
    const later = { ...benefit('p1', 200_000), date: '2026-09-30' };
    const two = compute(household([benefit('p1', 250_000), later], MAN_65));
    expect(said(two.assumptions)).toMatch(/birthday/);
    const oneDay = compute(household([benefit('p1', 250_000), benefit('p1', 200_000)], MAN_65));
    expect(said(oneDay.assumptions)).not.toMatch(/birthday/);
  });

  it('goes by the commune and the canton where you lived when it was paid: a move is refused', () => {
    for (const moved of ['within_canton', 'from_other_canton'] as const) {
      const h = household([benefit('p1', 200_000)], MAN_65);
      const r = compute({ ...h, capital: { ...h.capital!, moved } });
      expect(r.capital?.icc, moved).toBeNull();
      expect(said(r.unsupported), moved).toMatch(/when (it|the lump sum) was paid/);
    }
  });
});

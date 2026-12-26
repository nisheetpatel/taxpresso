// The small rules of the return, each against the worked examples and tables the canton prints
// (ju-2025-guide-general, by PDF page). The amounts are 2026's (ju-2026-arrete-indexation), equal to
// 2025's wherever an example of the guide uses them.
import { describe, expect, it } from 'vitest';
import { AMOUNTS_2026 as A } from '../src/2026/amounts.js';
import {
  carCost,
  generalCosts,
  insuranceMaximum,
  pensionerDeduction,
  pensionerIncome,
} from '../src/rules.js';

const chf = (francs: number) => Math.round(francs * 100);

describe('a car without usable public transport (code 500; p. 28 and 54)', () => {
  const car = A.carPerKm.value;
  it.each([
    // One rate for the whole distance of the year, by its band.
    [10, 225, 4_500, 3_150], // 4,500 km x 0.70
    [20, 200, 8_000, 5_200], // 8,000 km x 0.65, not 8,000 x 0.70
    [30, 225, 13_500, 8_775], // x 0.65
    [40, 225, 18_000, 10_800], // x 0.60
  ])('%i km there, %i days: %i km', (km, days, year, cost) => {
    expect(km * 2 * days).toBe(year);
    expect(carCost(km, days, car)).toBe(chf(cost));
  });
});

describe('general professional costs (p. 54)', () => {
  it('half-time CHF 1,000, full-time for three months CHF 500', () => {
    expect(generalCosts(A.generalCosts.value, 100)).toBe(chf(2_000));
    expect(generalCosts(A.generalCosts.value, 50)).toBe(chf(1_000));
    expect(generalCosts(A.generalCosts.value / 4, 100)).toBe(chf(500));
  });
});

describe('insurance premiums and interest on savings, the maximum (code 525; p. 30)', () => {
  const max = (married: boolean, notContributing: number, children = 0, young = 0) =>
    insuranceMaximum(A.insurance.value, { married, notContributing, children, young });
  it('married couples: both, one or neither pays into pillar 2 or 3a', () => {
    expect([max(true, 0), max(true, 1), max(true, 2)]).toEqual([
      chf(6_800),
      chf(7_590),
      chf(8_380),
    ]);
  });
  it('people alone', () => {
    expect([max(false, 0), max(false, 1)]).toEqual([chf(3_400), chf(4_190)]);
  });
  it('more per child, and per young person in training', () => {
    expect(max(true, 0, 2, 1)).toBe(chf(6_800 + 2 * 1_020 + 3_400));
  });
  it('half per child for parents taxed apart who share the child without child support', () => {
    expect(max(false, 0, 0.5)).toBe(chf(3_400 + 510));
  });
});

describe('AVS/AI pensioners (code 670)', () => {
  // The table of p. 37, row by row: [from, to, the deduction].
  const SINGLE = [
    [0, 29_000, 8_900],
    [29_100, 29_800, 8_300],
    [29_900, 30_700, 7_800],
    [30_800, 31_500, 7_200],
    [31_600, 32_400, 6_700],
    [32_500, 33_300, 6_200],
    [33_400, 34_100, 5_600],
    [34_200, 35_000, 5_100],
    [35_100, 35_800, 4_500],
    [35_900, 36_700, 4_000],
    [36_800, 37_600, 3_500],
    [37_700, 38_400, 2_900],
    [38_500, 39_300, 2_400],
    [39_400, 40_100, 1_800],
    [40_200, 41_000, 1_300],
    [41_100, 41_900, 800],
    [42_000, 42_700, 200],
    [42_800, 60_000, 0],
  ];
  const COUPLE = [
    [0, 37_100, 8_900, 10_300],
    [37_200, 37_900, 8_300, 9_700],
    [38_000, 38_800, 7_800, 9_200],
    [38_900, 39_600, 7_200, 8_600],
    [39_700, 40_500, 6_700, 8_100],
    [40_600, 41_400, 6_200, 7_600],
    [41_500, 42_200, 5_600, 7_000],
    [42_300, 43_100, 5_100, 6_500],
    [43_200, 43_900, 4_500, 5_900],
    [44_000, 44_800, 4_000, 5_400],
    [44_900, 45_700, 3_500, 4_900],
    [45_800, 46_500, 2_900, 4_300],
    [46_600, 47_400, 2_400, 3_800],
    [47_500, 48_200, 1_800, 3_200],
    [48_300, 49_100, 1_300, 2_700],
    [49_200, 50_000, 800, 2_200],
    [50_100, 50_800, 200, 1_600],
    [50_900, 51_700, 0, 1_100],
    [51_800, 52_500, 0, 500],
    [52_600, 90_000, 0, 0],
  ];
  const p = A.pensioner.value;
  it('someone alone', () => {
    for (const [from, to, ded] of SINGLE) {
      for (const income of [from!, to!]) {
        expect([income, pensionerDeduction(p, chf(income), false, 1)]).toEqual([income, chf(ded!)]);
      }
    }
  });
  it('a couple with one pension, or two', () => {
    for (const [from, to, one, two] of COUPLE) {
      for (const income of [from!, to!]) {
        expect([
          income,
          pensionerDeduction(p, chf(income), true, 1),
          pensionerDeduction(p, chf(income), true, 2),
        ]).toEqual([income, chf(one!), chf(two!)]);
      }
    }
  });
  it('the examples of p. 37 and 38: losses on a home and 3 % of wealth come on top', () => {
    const alone = pensionerIncome(p, {
      income: chf(35_500),
      excess: chf(2_475 + 480),
      taxableWealth: chf(75_000),
      married: false,
    });
    expect(alone).toBe(chf(38_995));
    expect(pensionerDeduction(p, alone, false, 1)).toBe(chf(2_400));
    const couple = pensionerIncome(p, {
      income: chf(50_000 - 5_700 - 10_600),
      excess: 0,
      taxableWealth: chf(245_000),
      married: true,
    });
    expect(couple).toBe(chf(37_630));
    expect(pensionerDeduction(p, couple, true, 2)).toBe(chf(9_700));
  });
});

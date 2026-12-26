// The deduction rules one by one, against the wording of the law and its ordinances (docs/sources/so).
import { describe, expect, it } from 'vitest';
import {
  donationDeduction,
  drivingCost,
  flatShare,
  mealsDeduction,
  medicalDeduction,
  pensionerDeduction,
  round5,
  soParamsFor,
  twoEarnerDeduction,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const A = soParamsFor(2026).amounts;

describe('the rules with a cap, a floor or a threshold', () => {
  it('meals: 15 a day, 3,200 a year; half with a canteen (StVO 13 § 4)', () => {
    expect(mealsDeduction(100, false, A.meals.value)).toBe(chf(1_500));
    expect(mealsDeduction(220, false, A.meals.value)).toBe(chf(3_200));
    expect(mealsDeduction(220, true, A.meals.value)).toBe(chf(1_600));
  });
  it('other costs of work: 3 % of the net salary, 2,000 to 4,000 (§ 6)', () => {
    const flat = (n: number) => flatShare(chf(n), A.professionalFlat.value);
    expect([flat(50_000), flat(100_000), flat(200_000)]).toEqual([
      chf(2_000),
      chf(3_000),
      chf(4_000),
    ]);
  });
  it('driving, there and back (§ 3)', () => {
    expect(drivingCost(12.5, 220, A.commuteKm.value.car)).toEqual({ km: 5_500, cost: chf(4_125) });
  });
  it('medical costs above 5 %', () => {
    expect(medicalDeduction(chf(5_000), chf(60_000), 500)).toEqual({
      threshold: chf(3_000),
      deduction: chf(2_000),
    });
    expect(medicalDeduction(chf(2_000), chf(60_000), 500).deduction).toBe(0);
  });
  it('two earners, pensioners, donations and the rounding', () => {
    expect(twoEarnerDeduction(chf(600), chf(1_000))).toBe(chf(600));
    expect(pensionerDeduction(-chf(500), chf(30_000), chf(5_200))).toBe(chf(5_200));
    expect(donationDeduction(chf(30_000), chf(100_000), 2_000, chf(100))).toEqual({
      cap: chf(20_000),
      deduction: chf(20_000),
    });
    expect([round5(1_002), round5(1_003), round5(20_045, 10)]).toEqual([1_000, 1_005, 2_005]);
  });
});

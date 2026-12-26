// The Valais rules with a table, a taper or a choice, checked against the canton's table of the year
// (vs-2026-deductions-forfaitaires p. 1), the law's words (LF) and the 2025 guide.
import { describe, expect, it } from 'vitest';
import {
  carCost,
  childAmount,
  debtInterestDeduction,
  fromThird,
  modestIncome,
  pensionerAlone,
  securitiesFlat,
  sideJobFlat,
  vsParamsFor,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const A = vsParamsFor(2026).amounts;

describe('a modest income (Art. 32 al. 3 lit. b), the table row by row', () => {
  // vs-2026-deductions-forfaitaires p. 1: net taxable income up to, deduction.
  const TABLE: [number, number][] = [
    [21_250, 21_250],
    [22_830, 19_125],
    [24_410, 17_000],
    [25_990, 14_875],
    [27_570, 12_750],
    [29_150, 10_625],
    [30_730, 8_500],
    [32_310, 6_375],
    [33_890, 4_250],
    [35_470, 2_125],
  ];
  const off = (income: number) => modestIncome(A.modestIncome.value, chf(income)) / 100;

  it('up to the top of each row, and the next row’s from one franc more', () => {
    TABLE.forEach(([top, amount], i) => {
      expect(off(top), String(top)).toBe(amount);
      expect(off(top + 1), String(top + 1)).toBe(TABLE[i + 1]?.[1] ?? 0);
    });
  });
  it('is never more than the income', () => {
    expect([off(0), off(5_000), off(-100)]).toEqual([0, 5_000, 0]);
  });
});

describe('an AVS pensioner alone (Art. 32 al. 3 let. d)', () => {
  const off = (income: number, wealth = 0) =>
    pensionerAlone(A.pensionerAlone.value, chf(income), chf(wealth)) / 100;
  it('3,000 up to 30,000, 2,000 up to 40,000, 1,000 up to 50,000', () => {
    expect([30_000, 30_001, 40_000, 40_001, 50_000, 50_001].map((x) => off(x))).toEqual([
      3_000, 2_000, 2_000, 1_000, 1_000, 0,
    ]);
    expect(off(1_200)).toBe(1_200);
  });
  it('with a taxable wealth under 100,000 only', () => {
    expect([off(30_000, 99_999), off(30_000, 100_000)]).toEqual([3_000, 0]);
  });
});

describe('the children (2510)', () => {
  const C = A.child.value;
  it('by age, halved for a child shared half and half', () => {
    expect((['under6', 'from6', 'from16'] as const).map((b) => childAmount(C, b, 1))).toEqual([
      786_000, 894_000, 1_193_000,
    ]);
    expect(childAmount(C, 'from6', 0.5)).toBe(447_000);
  });
  it('1,240 more for each from the third', () => {
    expect([1, 2, 3, 4].map((n) => fromThird(C, Array(n).fill(1)))).toEqual([
      0, 0, 124_000, 248_000,
    ]);
    // Two in full and one by half: the half one is the third.
    expect(fromThird(C, [0.5, 1, 1])).toBe(62_000);
  });
});

describe('a car (guide p. 27)', () => {
  const cost = (km: number, days: number) => carCost(km, days, A.carPerKm.value);
  it('at the rate of each band', () => {
    // 100 days there and back: 75 km a day one way is 15,000 km.
    const rows: [number, number][] = [
      [75, 75],
      [75.5, 65],
      [87.5, 65],
      [100, 60],
      [125, 55],
      [150, 45],
      [200, 40],
    ];
    for (const [km, rate] of rows) {
      expect(cost(km, 100)?.rate, `${km} km`).toBe(rate);
      expect(cost(km, 100)?.cost, `${km} km`).toBe(Math.round((km * 200 * rate) / 100) * 100);
    }
    expect(cost(200.5, 100)).toBeUndefined();
  });
});

describe('the flat amounts', () => {
  it('a side job: 20 %, 800 to 2,400, never more than its pay', () => {
    const flat = (net: number) => sideJobFlat(chf(net), A.sideJobFlat.value) / 100;
    expect([0, 500, 3_000, 4_000, 6_000, 12_000, 20_000].map(flat)).toEqual([
      0, 500, 800, 800, 1_200, 2_400, 2_400,
    ]);
  });
  it('the securities: 1 per mille, at most 1,000', () => {
    const flat = (value: number) => securitiesFlat(chf(value), A.securitiesFlat.value) / 100;
    expect([0, 60_000, 1_000_000, 3_000_000].map(flat)).toEqual([0, 60, 1_000, 1_000]);
  });
  it('the debt interest: up to the income from wealth plus 50,000', () => {
    expect(debtInterestDeduction(chf(60_000), chf(2_000), 5_000_000)).toEqual({
      cap: chf(52_000),
      deduction: chf(52_000),
    });
    expect(debtInterestDeduction(chf(6_000), 0, 5_000_000).deduction).toBe(chf(6_000));
  });
});

it('the whole table of the canton, as printed (vs-2026-deductions-forfaitaires p. 1)', () => {
  expect(A.insurance.value).toEqual({ married: 760_000, other: 380_000, perChild: 113_000 });
  expect(A.childcare.value).toBe(1_000_000);
  expect(A.ownChildcare.value).toBe(313_000);
  expect(A.twoEarner.value).toBe(700_000);
  expect(A.workingPensioner.value).toBe(700_000);
  expect(A.party.value).toBe(2_093_000);
  expect(A.training.value).toBe(1_255_000);
  expect(A.taxCut.value).toEqual({ shareBp: 3_500, min: 68_000, max: 490_000 });
  expect(A.childRebate.value).toBe(30_000);
  expect(A.wealthDeduction.value).toEqual({ family: 9_000_000, other: 4_500_000 });
  expect(A.pillar3a.value.withFund).toBe(725_800);
  expect(A.pillar3a.value.withoutFundMax).toBe(3_628_800);
});

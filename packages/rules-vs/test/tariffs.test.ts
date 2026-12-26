// The scales of Valais against what the law prints: annex 1 of the Loi fiscale (the canton's table at
// an indexation of 170 %, vs-2026-law-loi-fiscale p. 204 and 205), the communes' table (art. 178,
// p. 102 and 103) and the wealth table (art. 60, p. 41).
import { describe, expect, it } from 'vitest';
import { INCOME_CANTON_2026, INCOME_COMMUNES_2026, WEALTH_2026 } from '../src/2026/tariffs.js';
import { incomeRate, incomeTax, toBase, wealthRate, wealthTax } from '../src/tariff.js';

/** Annex 1: [income in CHF, rate in ten thousandths of a percent, tax in centimes]. */
const ANNEX_170: readonly [number, number, number][] = [
  [9_700, 20_000, 19_400],
  [19_500, 28_009, 54_620],
  [29_200, 36_966, 107_940],
  [38_900, 45_928, 178_660],
  [58_400, 59_952, 350_120],
  [77_900, 73_962, 576_165],
  [97_400, 86_974, 847_125],
  [116_900, 101_978, 1_192_115],
  [136_300, 114_923, 1_566_405],
  [194_800, 134_992, 2_629_645],
  [214_300, 135_498, 2_903_730],
  [233_800, 135_999, 3_179_650],
  [253_200, 136_496, 3_456_090],
  [272_700, 136_997, 3_735_905],
  [292_200, 137_497, 4_017_665],
  [311_700, 137_997, 4_301_380],
  [331_200, 138_498, 4_587_045],
  [350_800, 139_001, 4_876_145],
  [370_300, 139_501, 5_165_720],
  [389_800, 140_000, 5_457_200],
];

/** Art. 178 al. 1: [income in CHF, tax in CHF]. */
const COMMUNES_100: readonly [number, number][] = [
  [5_000, 100],
  [10_000, 270],
  [15_000, 540],
  [20_000, 880],
  [30_000, 1_740],
  [40_000, 2_720],
  [50_000, 3_750],
  [60_000, 4_800],
  [70_000, 5_880],
  [80_000, 7_040],
  [90_000, 8_100],
  [100_000, 9_100],
  [110_000, 10_120],
  [120_000, 11_160],
  [130_000, 12_220],
  [140_000, 13_300],
  [150_000, 14_400],
  [160_000, 15_520],
  [170_000, 16_660],
  [180_000, 17_820],
  [190_000, 18_905],
  [200_000, 20_000],
];

/** Art. 60 al. 1: [wealth in CHF, tax in CHF]. */
const WEALTH: readonly [number, number][] = [
  [10_000, 10],
  [20_000, 24],
  [30_000, 39],
  [50_000, 75],
  [100_000, 170],
  [200_000, 380],
  [300_000, 600],
  [400_000, 840],
  [500_000, 1_100],
  [600_000, 1_356],
  [700_000, 1_624],
  [800_000, 1_904],
  [900_000, 2_196],
  [1_000_000, 2_500],
  [1_100_000, 2_805],
  [1_200_000, 3_120],
  [1_300_000, 3_445],
  [1_400_000, 3_780],
  [1_500_000, 4_125],
  [1_600_000, 4_480],
  [1_700_000, 4_845],
  [1_800_000, 5_220],
  [1_900_000, 5_605],
  [2_000_000, 6_000],
];

describe('the canton’s income scale', () => {
  const at170 = { ...INCOME_CANTON_2026.value, index: 170 };

  it('gives the rates and taxes annex 1 prints at 170 %, but two rows', () => {
    for (const [income, rate, tax] of ANNEX_170) {
      expect([income, incomeRate(at170, income)]).toEqual([income, rate]);
      expect([income, incomeTax(at170, income * 100)]).toEqual([income, tax]);
    }
  });

  it('differs from the annex on two rows, whose figures no other row’s rule gives', () => {
    // Printed: 12.9938 % and CHF 20'244.30.
    expect(incomeRate(at170, 155_800)).toBe(129_922);
    expect(incomeTax(at170, 15_580_000)).toBe(2_024_185);
    // Printed: 13.2986 % and CHF 23'312.45.
    expect(incomeRate(at170, 175_300)).toBe(132_986);
    expect(incomeTax(at170, 17_530_000)).toBe(2_331_250);
  });

  it('is indexed at 173 % in 2026, the steps of 10 % compounding', () => {
    expect(INCOME_CANTON_2026.value.index).toBe(173);
    expect(toBase(10_000, 173)).toBe(4_979);
    expect(incomeRate(INCOME_CANTON_2026.value, 10_000)).toBe(20_000);
  });

  it('drops fractions under CHF 100 and stops at 14 %', () => {
    const s = INCOME_CANTON_2026.value;
    expect(incomeTax(s, 6_009_999)).toBe(incomeTax(s, 6_000_000));
    expect(incomeTax(s, 100_000_000)).toBe(14_000_000);
    expect(incomeTax(s, 0)).toBe(0);
  });
});

describe('the communes’ income scale', () => {
  it('gives every tax art. 178 prints at 100 %', () => {
    const s = { ...INCOME_COMMUNES_2026.value, index: 100 };
    for (const [income, tax] of COMMUNES_100) {
      expect([income, incomeTax(s, income * 100)]).toEqual([income, tax * 100]);
    }
    expect(incomeTax(s, 100_000_000)).toBe(10_000_000);
  });
});

describe('the wealth scale', () => {
  it('gives every tax art. 60 prints', () => {
    for (const [wealth, tax] of WEALTH) {
      expect([wealth, wealthTax(WEALTH_2026.value, wealth * 100)]).toEqual([wealth, tax * 100]);
    }
  });

  it('takes the rate of the class on the whole wealth, in whole CHF 1’000', () => {
    expect(wealthRate(WEALTH_2026.value, 20_099_999)).toBe(190);
    expect(wealthRate(WEALTH_2026.value, 20_100_000)).toBe(200);
    expect(wealthTax(WEALTH_2026.value, 99_999)).toBe(0);
    expect(wealthTax(WEALTH_2026.value, 500_000_000)).toBe(1_500_000);
  });
});

// The scales of 2026 against every row the canton prints (ju-2026-tariff p. 1 to 3): the State's tax,
// "établi en fonction d'une quotité de 2.85". One row is a misprint, 20 centimes low: from the rows
// before and after it, the table's own steps of CHF 15.8403 give 22,278.85, as the decree's rates do.
import { describe, expect, it } from 'vitest';
import {
  INCOME_FAMILY_2026,
  INCOME_SINGLE_2026,
  STATE_RATE_2026,
  WEALTH_2026,
} from '../src/2026/tariffs.js';
import { incomeTax, wealthTax } from '../src/tariff.js';

const centimes = (francs: number) => Math.round(francs * 100);

// [taxable income or wealth, the State's tax], in CHF.
const FAMILY: readonly (readonly [number, number])[] = [
  [12_700, 2.5],
  [13_000, 10.05],
  [14_000, 35.1],
  [15_000, 60.2],
  [16_000, 85.25],
  [18_800, 155.5],
  [18_900, 161.95],
  [19_000, 168.45],
  [20_000, 233.1],
  [22_000, 362.45],
  [24_000, 491.75],
  [26_000, 621.1],
  [28_100, 756.9],
  [28_200, 766.15],
  [29_000, 840.05],
  [30_000, 932.45],
  [32_000, 1_117.25],
  [34_000, 1_302.05],
  [36_000, 1_486.85],
  [38_000, 1_671.6],
  [40_000, 1_856.4],
  [42_000, 2_041.2],
  [44_000, 2_226],
  [48_400, 2_632.55],
  [48_500, 2_644.3],
  [50_000, 2_820.5],
  [60_000, 3_995.3],
  [65_000, 4_582.65],
  [70_000, 5_170.05],
  [75_000, 5_757.45],
  [80_000, 6_344.85],
  [90_600, 7_590.1],
  [90_700, 7_603.7],
  [95_000, 8_188.35],
  [100_000, 8_868.25],
  [120_000, 11_587.7],
  [130_000, 12_947.45],
  [140_000, 14_307.15],
  [150_000, 15_666.9],
  [160_000, 17_026.65],
  [170_000, 18_386.4],
  [180_000, 19_746.1],
  [190_000, 21_105.85],
  [203_100, 22_887.1],
  [203_200, 22_903.35],
  [220_000, 25_631.05],
  [250_000, 30_502],
  [300_000, 38_620.2],
  [350_000, 46_738.45],
  [400_000, 54_856.65],
  [437_600, 60_961.6],
];
const SINGLE: readonly (readonly [number, number])[] = [
  [7_000, 4.75],
  [8_000, 52.25],
  [9_000, 99.75],
  [10_000, 147.3],
  [11_000, 194.8],
  [12_000, 242.3],
  [13_000, 289.8],
  [14_700, 370.55],
  [14_800, 379.55],
  [15_000, 397.5],
  [16_000, 487.25],
  [17_000, 577],
  [18_000, 666.75],
  [19_000, 756.5],
  [20_000, 846.25],
  [21_000, 936],
  [22_000, 1_025.7],
  [24_000, 1_205.2],
  [26_000, 1_384.7],
  [28_700, 1_627.05],
  [28_800, 1_638.5],
  [30_000, 1_776.3],
  [32_000, 2_005.95],
  [34_000, 2_235.6],
  [36_000, 2_465.25],
  [38_000, 2_694.9],
  [40_000, 2_924.55],
  [42_000, 3_154.2],
  [46_000, 3_613.5],
  [50_500, 4_130.25],
  [50_600, 4_144.25],
  [52_000, 4_340.1],
  [55_000, 4_759.8],
  [60_000, 5_459.35],
  [65_000, 6_158.9],
  [70_000, 6_858.4],
  [75_000, 7_557.95],
  [80_000, 8_257.5],
  [85_000, 8_957],
  [92_700, 10_034.3],
  [92_800, 10_050.15],
  [100_000, 11_190.65],
  [110_000, 12_774.65],
  [120_000, 14_358.7],
  [130_000, 15_942.75],
  [140_000, 17_526.75],
  [150_000, 19_110.8],
  [160_000, 20_694.8],
  [170_000, 22_278.65],
  [180_000, 23_862.9],
  [190_000, 25_446.9],
  [205_200, 27_854.65],
];
const WEALTH: readonly (readonly [number, number])[] = [
  [58_000, 82.65],
  [60_000, 85.5],
  [70_000, 99.75],
  [80_000, 114],
  [90_000, 128.25],
  [112_000, 159.6],
  [113_000, 161.75],
  [120_000, 176.7],
  [130_000, 198.1],
  [140_000, 219.45],
  [150_000, 240.85],
  [160_000, 262.2],
  [170_000, 283.6],
  [180_000, 304.95],
  [190_000, 326.35],
  [200_000, 347.7],
  [210_000, 369.1],
  [220_000, 390.45],
  [230_000, 411.85],
  [240_000, 433.2],
  [250_000, 454.6],
  [260_000, 475.95],
  [270_000, 497.35],
  [280_000, 518.7],
  [290_000, 540.1],
  [300_000, 561.45],
  [310_000, 582.85],
  [320_000, 604.2],
  [330_000, 625.6],
  [340_000, 646.95],
  [350_000, 668.35],
  [360_000, 689.7],
  [370_000, 711.1],
  [380_000, 732.45],
  [390_000, 753.85],
  [449_000, 879.95],
  [450_000, 882.65],
  [460_000, 909.7],
  [475_000, 950.35],
  [500_000, 1_018],
  [550_000, 1_153.4],
  [600_000, 1_288.75],
  [700_000, 1_559.5],
  [750_000, 1_694.9],
  [800_000, 1_830.25],
  [842_000, 1_944],
  [843_000, 1_947.1],
  [900_000, 2_125.8],
  [1_000_000, 2_439.3],
  [1_100_000, 2_752.8],
  [1_200_000, 3_066.3],
  [1_300_000, 3_379.8],
  [1_400_000, 3_693.3],
  [1_500_000, 4_006.8],
  [1_600_000, 4_320.3],
  [1_685_000, 4_586.8],
];

const MISPRINT = [170_000, 22_278.65];

describe('Jura’s scales of 2026 (LI art. 35 and 48, as indexed)', () => {
  it('gives every printed tax on income, for a family (p. 1) and for others (p. 2)', () => {
    for (const [scale, rows, misprints] of [
      [INCOME_FAMILY_2026, FAMILY, []],
      [INCOME_SINGLE_2026, SINGLE, [MISPRINT]],
    ] as const) {
      const wrong = rows.filter(
        ([chf, tax]) =>
          incomeTax(scale.value, centimes(chf), STATE_RATE_2026.value) !== centimes(tax),
      );
      expect(wrong).toEqual(misprints);
    }
  });

  it('gives CHF 22,278.85 where the table misprints it', () => {
    const tax = incomeTax(INCOME_SINGLE_2026.value, centimes(170_000), STATE_RATE_2026.value);
    expect(tax).toBe(centimes(22_278.85));
  });

  it('gives every printed tax on wealth (p. 3), and none under CHF 58,000', () => {
    const tax = (chf: number) => wealthTax(WEALTH_2026.value, centimes(chf), STATE_RATE_2026.value);
    expect(WEALTH.filter(([chf, printed]) => tax(chf) !== centimes(printed))).toEqual([]);
    expect(tax(57_999)).toBe(0);
  });

  it('takes income down to CHF 100 and wealth down to CHF 1,000 (LI art. 150)', () => {
    const rate = STATE_RATE_2026.value;
    const income = INCOME_SINGLE_2026.value;
    expect(incomeTax(income, centimes(50_599.95), rate)).toBe(centimes(4_130.25));
    expect(incomeTax(income, centimes(6_999), rate)).toBe(0);
    expect(wealthTax(WEALTH_2026.value, centimes(69_999), rate)).toBe(centimes(98.35));
  });

  it('refuses an income too large to count exactly', () => {
    const income = INCOME_SINGLE_2026.value;
    expect(() => incomeTax(income, Number.MAX_SAFE_INTEGER, 285)).toThrow(RangeError);
  });
});

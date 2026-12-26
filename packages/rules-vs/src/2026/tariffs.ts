// The scales of Valais for the tax year 2026. The table of the canton at 100 % is printed by no
// document Taxpresso could fetch: the law prints it at 170 % (annex 1, state of 2024), and the
// Federal Tax Administration's calculator holds it at 100 %. The two agree on every row of the annex
// but one (../tariff.ts, test/tariffs.test.ts). The indexation for 2026 is the canton's own figure.
import type { Cited } from '@taxpresso/rules-ch';
import type { IncomeScale, IndexedScale, WealthScale } from '../tariff.js';

const LAW = 'vs-2026-law-loi-fiscale';

export const INCOME_CANTON_2026: Cited<IndexedScale> = {
  value: {
    index: 173,
    classes: [
      [5_000, 20_000],
      [10_000, 28_000],
      [20_000, 46_000],
      [30_000, 60_000],
      [40_000, 74_000],
      [50_000, 87_000],
      [60_000, 102_000],
      [70_000, 115_000],
      [80_000, 130_000],
      [90_000, 133_000],
      [100_000, 135_000],
      [200_000, 140_000],
    ],
  },
  source: `${LAW} art. 32 al. 1, 2 and 4 (p. 28 to 30), annexe 1 (p. 204 and 205); ch-na-simulateur-fiscal (Valais, 2026: barème de l’impôt cantonal sur le revenu); vs-2026-deductions-forfaitaires p. 1 (indexation 173 %); vs-2026-tariff-canton-communes-page (dès 2026: 173 %)`,
};

/** The communes' scale at 100 %: each commune indexes it its own way (./communes.ts). */
export const INCOME_COMMUNES_2026: Cited<IncomeScale> = {
  value: {
    classes: [
      [5_000, 20_000],
      [10_000, 27_000],
      [15_000, 36_000],
      [20_000, 44_000],
      [30_000, 58_000],
      [40_000, 68_000],
      [50_000, 75_000],
      [60_000, 80_000],
      [70_000, 84_000],
      [80_000, 88_000],
      [90_000, 90_000],
      [100_000, 91_000],
      [110_000, 92_000],
      [120_000, 93_000],
      [130_000, 94_000],
      [140_000, 95_000],
      [150_000, 96_000],
      [160_000, 97_000],
      [170_000, 98_000],
      [180_000, 99_000],
      [190_000, 99_500],
      [200_000, 100_000],
    ],
  },
  source: `${LAW} art. 178 al. 1, 2 and 5 (p. 102 to 104)`,
};

/**
 * Art. 60 prints 2.8 per mille for 1'601'000 to 1'700'000 beside a tax of CHF 4'845, which is 2.85
 * per mille of 1'700'000: the printed tax and the calculator's scale both give 2.85.
 */
export const WEALTH_2026: Cited<WealthScale> = {
  value: {
    classes: [
      [10_000, 100],
      [20_000, 120],
      [30_000, 130],
      [50_000, 150],
      [100_000, 170],
      [200_000, 190],
      [300_000, 200],
      [400_000, 210],
      [500_000, 220],
      [600_000, 226],
      [700_000, 232],
      [800_000, 238],
      [900_000, 244],
      [1_000_000, 250],
      [1_100_000, 255],
      [1_200_000, 260],
      [1_300_000, 265],
      [1_400_000, 270],
      [1_500_000, 275],
      [1_600_000, 280],
      [1_700_000, 285],
      [1_800_000, 290],
      [1_900_000, 295],
      [Number.POSITIVE_INFINITY, 300],
    ],
  },
  source: `${LAW} art. 60 al. 1 and 2 (p. 41 and 42), art. 179 (p. 104); ch-na-simulateur-fiscal (Valais, 2026: barème de l’impôt sur la fortune)`,
};

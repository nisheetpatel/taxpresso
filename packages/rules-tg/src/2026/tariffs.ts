// Thurgau's tariffs and the cantonal multiplier, tax year 2026.
// - Income: StG § 37 Abs. 1 prints the amounts of 2017; the ordinance on the cold progression sets
//   those that apply (VAKP § 2, tg-2026-law-kalte-progression p. 1 and 2). The annex to the law (tg-2026-tariff-einfache-steuer)
//   prints the einfache Steuer for every 100 francs. scripts/tg-tariff.mjs --check compares them all.
// - Wealth: StG § 54. That the taxable wealth counts in whole thousands is how the Federal Tax
//   Administration's calculator works it out: the canton's documents don't say.
// - The cantonal multiplier (Staatssteuerfuss) is in the calculator, with each commune's.
import type { Cited } from '@taxpresso/rules-ch';
import type { IncomeTariff, WealthTariff } from '../tariff.js';

/** The einfache Steuer on income: brackets in CHF with their rates in tenths of a percent. */
export const INCOME_2026: Cited<IncomeTariff> = {
  source:
    'tg-2026-law-kalte-progression § 2 (p. 1 and 2); tg-na-law-steuergesetz § 37 (p. 21: Divisor 2); tg-2026-tariff-einfache-steuer p. 1 to 94; tg-na-stp-37-1-einkommenssteuer ch. 1.1',
  value: {
    brackets: [
      [12_200, 0],
      [2_400, 20],
      [2_200, 30],
      [2_100, 40],
      [2_100, 50],
      [15_800, 60],
      [47_600, 70],
      [74_000, 75],
    ],
    topRate: 80,
    divisor: 2,
  },
};

/** The einfache Steuer on wealth: 1.1 per mille, in whole thousands of francs. */
export const WEALTH_2026: Cited<WealthTariff> = {
  source:
    'tg-na-law-steuergesetz § 54 Abs. 1 (p. 25); tg-na-stp-53-1-vermoegenssteuer-berechnung ch. 2; ch-na-simulateur-fiscal (Thurgau, 2026: a taxable wealth of 100,900 pays 110, of 454,999 pays 499)',
  value: { rate: 11, step: 1_000 },
};

/** The cantonal multiplier (Staatssteuerfuss), in hundredths of a percent of the einfache Steuer. */
export const MULTIPLIER_2026: Cited<number> = {
  source:
    'ch-na-simulateur-fiscal (Thurgau, 2026: canton 109 %); tg-na-law-steuergesetz § 6 (p. 2)',
  value: 10_900,
};

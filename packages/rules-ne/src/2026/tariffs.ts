// Neuchâtel's scales and cantonal coefficient, tax year 2026.
// - Income: LCdir art. 40bquater, "Périodes fiscales 2024 à 2026" (ne-na-law-lcdir, état au 1er
//   janvier 2026): for each class its rate and "l'impôt dû pour le revenu maximal de la catégorie",
//   in whole francs, from which the next class goes on; above CHF 412,000, 13.86 % of the part
//   above. The Service des contributions prints the same scale for 2024 to 2026
//   (ne-na-tariff-coefficients-baremes-page) and, row by row, the tax of every income up to one
//   million (ne-2025-tariff-revenu-pp, "applicable dès le 1er janvier 2024").
// - Wealth: LCdir art. 53, "Table de calcul applicable dès le 1er janvier 2021"
//   (ne-2025-tariff-fortune-pp).
// - Coefficient: decree of 2 December 2025, 124 % for 2025 and 2026 (125 % from 2027).
// scripts/ne-tariff.mjs --check compares every row of both printed tables with these scales.
// No imports of values: the scripts read this module with Node's type stripping.
import type { Cited } from '@taxpresso/rules-ch';
import type { NeScale } from '../tariff.js';

const LAW = 'ne-na-law-lcdir';

/** The income scale of the base tax: rates in ten-thousandths of a percent (11.484 % -> 114,840). */
export const INCOME_2026: Cited<NeScale> = {
  source: `${LAW} art. 40bquater (p. 28 and 29); ne-2025-tariff-revenu-pp p. 1 to 172; ne-na-tariff-coefficients-baremes-page (table "Barème en vigueur depuis le 1er janvier 2024, valable pour les périodes fiscales 2024 à 2026")`,
  value: {
    denominator: 1_000_000,
    step: 100,
    classes: [
      [0, 0, 0],
      [7_700, 0, 19_800],
      [10_300, 51, 39_600],
      [15_500, 257, 79_200],
      [20_600, 661, 114_840],
      [30_900, 1_844, 117_810],
      [41_200, 3_058, 121_770],
      [51_500, 4_312, 126_720],
      [61_800, 5_617, 131_670],
      [72_100, 6_973, 136_620],
      [82_400, 8_380, 140_580],
      [92_700, 9_828, 143_550],
      [103_000, 11_307, 146_520],
      [113_300, 12_816, 149_490],
      [123_600, 14_356, 152_460],
      [133_900, 15_926, 153_450],
      [144_200, 17_507, 154_440],
      [154_500, 19_097, 155_430],
      [164_800, 20_698, 157_410],
      [175_100, 22_320, 159_390],
      [185_400, 23_961, 160_380],
      [195_700, 25_613, 160_380],
      [206_000, 27_265, 133_650],
      [309_000, 41_031, 136_125],
      [412_000, 55_052, 138_600],
    ],
    familyShareBp: 5_200,
    lastRow: 1_000_000,
    // p. 62: 47,079.80, where the scale gives 47,079.75.
    printed: [[362_800, 'family', 4_707_980]],
  },
};

/** The wealth scale of the base tax: per mille in ten-thousandths (3 ‰ -> 30 / 10,000). */
export const WEALTH_2026: Cited<NeScale> = {
  source: `${LAW} art. 53 (p. 33); ne-2025-tariff-fortune-pp p. 1 to 24; ne-na-tariff-coefficients-baremes-page (table "Barème sur la fortune")`,
  value: {
    denominator: 10_000,
    step: 1_000,
    classes: [
      [0, 0, 0],
      [50_000, 0, 30],
      [200_000, 450, 40],
      [350_000, 1_050, 50],
      [500_000, 1_800, 36],
    ],
    familyShareBp: 5_200,
    lastRow: 1_000_000,
    printed: [],
  },
};

/** The coefficient of the cantonal tax on income and wealth, in hundredths of a percent. */
export const COEFFICIENT_2026: Cited<number> = {
  source:
    'ne-na-coefficients-decree-rsn-631-00 art. 1 al. 6 (p. 1); ne-2025-coefficients-decree-fo50 p. 1; ne-na-tariff-coefficients-baremes-page (table "Années 2024 à 2026", État)',
  value: 12_400,
};

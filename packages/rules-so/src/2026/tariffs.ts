// Solothurn's tariffs and the canton's multiplier, tax year 2026.
// - Income: StG § 44 Abs. 1 as the Steuerverordnung Nr. 20 adjusts it to prices from 1 January 2026
//   (§ 1bis).
// - Wealth: StG § 72, the law in force; its amounts are not indexed (§ 45 names the income tax only).
// - The canton's Steuerfuss: decided each year by the cantonal parliament (§ 5 Abs. 3). Its decision
//   for 2026 could not be fetched (docs/sources/so/NOTES.md); the federal calculator holds 104 % for
//   2026, in each of the 104 communes (scripts/so-communes.mjs stops if it holds another).
import type { Cited } from '@taxpresso/rules-ch';
import type { StepTariff } from '../tariff.js';

const LAW = 'so-2026-law-steuergesetz';

/** § 44 Abs. 1 as adjusted for 2026: percent with two decimals (4.50 % is 450). */
export const INCOME_2026: Cited<StepTariff> = {
  source: `so-2026-tariff-steuerverordnung-20 § 1bis (p. 1 and 2); ${LAW} § 44 Abs. 1 (p. 24), § 45 (p. 24 and 25)`,
  value: {
    denominator: 10_000,
    steps: [
      [12_400, 0],
      [4_100, 450],
      [4_100, 500],
      [3_100, 650],
      [2_100, 800],
      [3_100, 900],
      [11_300, 950],
      [15_500, 1_000],
      [45_400, 1_050],
      [218_800, 1_150],
    ],
    from: 319_900,
    whole: 1_050,
  },
};

/** § 72 Abs. 1: per mille with two decimals (1,25 ‰ is 125). */
export const WEALTH_2026: Cited<StepTariff> = {
  source: `${LAW} § 72 Abs. 1 (p. 34)`,
  value: {
    denominator: 100_000,
    steps: [
      [50_000, 75],
      [50_000, 100],
      [50_000, 125],
      [850_000, 100],
      [1_000_000, 140],
      [1_000_000, 150],
    ],
    from: 3_000_000,
    whole: 130,
  },
};

/** The canton's Steuerfuss for natural persons in 2026, in percent of the whole State tax. */
export const CANTONAL_RATE_2026: Cited<number> = {
  source: `ch-na-simulateur-fiscal (Solothurn, 2026: Steuerfuss Kanton); ${LAW} § 5 Abs. 2 and 3 (p. 2)`,
  value: 104,
};

/** The canton's personal tax of every adult, in centimes; the communes' is in ./communes.ts. */
export const PERSONAL_2026: Cited<number> = {
  source: `${LAW} § 73 (p. 34), § 5 Abs. 4 (p. 2)`,
  value: 3_000,
};

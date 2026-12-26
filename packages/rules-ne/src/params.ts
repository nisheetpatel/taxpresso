// Every constant of one Neuchâtel tax year, as the engine reads them, each cited (SPEC.md section
// 7). Tax year 2026 only: the income and wealth scales (LCdir art. 40bquater and 53), the canton's
// coefficient (the coefficient decree), the deduction amounts (LCdir, RELCdir, the canton's 2026
// table of deductions) and the communes with their coefficients (the canton's page "Coefficients et
// barèmes"). Any other year fails closed.
import type { Cited } from '@taxpresso/rules-ch';
import { AMOUNTS_2026 } from './2026/amounts.js';
import { COMMUNES_2026 } from './2026/communes.js';
import { COEFFICIENT_2026, INCOME_2026, WEALTH_2026 } from './2026/tariffs.js';
import type { NeAmounts } from './amounts.js';
import type { NeCommune } from './communes.js';
import type { NeScale } from './tariff.js';

export const NE_TAX_YEARS = [2026] as const;
export type NeTaxYear = (typeof NE_TAX_YEARS)[number];

export interface NeYearParams {
  taxYear: NeTaxYear;
  incomeScale: Cited<NeScale>;
  wealthScale: Cited<NeScale>;
  /** The coefficient of the cantonal tax on income and wealth, in hundredths of a percent. */
  coefficient: Cited<number>;
  amounts: NeAmounts;
  communes: Cited<readonly NeCommune[]>;
}

const PARAMS: Record<NeTaxYear, NeYearParams> = {
  2026: {
    taxYear: 2026,
    incomeScale: INCOME_2026,
    wealthScale: WEALTH_2026,
    coefficient: COEFFICIENT_2026,
    amounts: AMOUNTS_2026,
    communes: COMMUNES_2026,
  },
};

export function isNeTaxYear(year: number): year is NeTaxYear {
  return (NE_TAX_YEARS as readonly number[]).includes(year);
}

/** The constants of a Neuchâtel tax year; any other year fails closed. */
export function neParamsFor(taxYear: number): NeYearParams {
  if (!isNeTaxYear(taxYear)) {
    throw new RangeError(
      `Neuchâtel tax year ${taxYear} is not supported: no official values for it.`,
    );
  }
  return PARAMS[taxYear];
}

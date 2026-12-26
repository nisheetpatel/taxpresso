// Every constant of one Jura tax year, as the engine reads them, each cited (SPEC.md section 7).
// Tax year 2026: the scales and the deductions (the decree of 24 February 2026), the State's
// quotité, and the communes with theirs and the churches' rates (the canton's table for 2026). Any
// other year fails closed.
import type { BracketScale, Cited } from '@taxpresso/rules-ch';
import { AMOUNTS_2026 } from './2026/amounts.js';
import {
  INCOME_FAMILY_2026,
  INCOME_SINGLE_2026,
  STATE_RATE_2026,
  WEALTH_2026,
} from './2026/tariffs.js';
import type { JuAmounts } from './amounts.js';
import { communesFor, type JuCommunes } from './communes.js';

export const JU_TAX_YEARS = [2026] as const;
export type JuTaxYear = (typeof JU_TAX_YEARS)[number];

export interface JuYearParams {
  taxYear: JuTaxYear;
  /** Income: married couples and parents keeping house alone with their children; anyone else. */
  incomeScale: { family: Cited<BracketScale>; single: Cited<BracketScale> };
  /** Wealth, taxed only from an amount. */
  wealthScale: Cited<BracketScale & { from: number }>;
  /** The State's quotité, in hundredths. */
  stateRate: Cited<number>;
  amounts: JuAmounts;
  communes: Cited<JuCommunes>;
}

const PARAMS: Record<JuTaxYear, JuYearParams> = {
  2026: {
    taxYear: 2026,
    incomeScale: { family: INCOME_FAMILY_2026, single: INCOME_SINGLE_2026 },
    wealthScale: WEALTH_2026,
    stateRate: STATE_RATE_2026,
    amounts: AMOUNTS_2026,
    communes: communesFor(2026),
  },
};

export function isJuTaxYear(year: number): year is JuTaxYear {
  return (JU_TAX_YEARS as readonly number[]).includes(year);
}

/** The constants of a Jura tax year; any other year fails closed. */
export function juParamsFor(taxYear: number): JuYearParams {
  if (!isJuTaxYear(taxYear)) {
    throw new RangeError(`Jura tax year ${taxYear} is not supported: no official values for it.`);
  }
  return PARAMS[taxYear];
}

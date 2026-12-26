// Every constant of one Valais tax year, as the engine reads them, each cited (SPEC.md section 7).
// Tax year 2026 only: any other year fails closed.
import type { Cited } from '@taxpresso/rules-ch';
import { AMOUNTS_2026 } from './2026/amounts.js';
import { COMMUNES_2026 } from './2026/communes.js';
import { INCOME_CANTON_2026, INCOME_COMMUNES_2026, WEALTH_2026 } from './2026/tariffs.js';
import type { VsAmounts } from './amounts.js';
import type { VsCommune } from './communes.js';
import type { IncomeScale, IndexedScale, WealthScale } from './tariff.js';

export const VS_TAX_YEARS = [2026] as const;
export type VsTaxYear = (typeof VS_TAX_YEARS)[number];

export interface VsYearParams {
  taxYear: VsTaxYear;
  income: { canton: Cited<IndexedScale>; communes: Cited<IncomeScale> };
  wealth: Cited<WealthScale>;
  amounts: VsAmounts;
  communes: Cited<readonly VsCommune[]>;
}

const PARAMS: Record<VsTaxYear, VsYearParams> = {
  2026: {
    taxYear: 2026,
    income: { canton: INCOME_CANTON_2026, communes: INCOME_COMMUNES_2026 },
    wealth: WEALTH_2026,
    amounts: AMOUNTS_2026,
    communes: COMMUNES_2026,
  },
};

export function isVsTaxYear(year: number): year is VsTaxYear {
  return (VS_TAX_YEARS as readonly number[]).includes(year);
}

/** The constants of a Valais tax year; any other year fails closed. */
export function vsParamsFor(taxYear: number): VsYearParams {
  if (!isVsTaxYear(taxYear)) {
    throw new RangeError(`Valais tax year ${taxYear} is not supported: no official values for it.`);
  }
  return PARAMS[taxYear];
}

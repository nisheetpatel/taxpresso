// Every constant of one Thurgau tax year, as the engine reads them, each cited (SPEC.md section 7).
// Tax year 2026: the income tariff and the social deductions (VAKP), the wealth tariff (StG § 54),
// the deduction amounts of the law and its ordinances, and the multipliers of the canton, the
// communes and the churches. Any other year fails closed.
import type { Cited } from '@taxpresso/rules-ch';
import { AMOUNTS_2026 } from './2026/amounts.js';
import { COMMUNES_2026 } from './2026/communes.js';
import { INCOME_2026, MULTIPLIER_2026, WEALTH_2026 } from './2026/tariffs.js';
import type { TgAmounts } from './amounts.js';
import type { TgCommune } from './communes.js';
import type { IncomeTariff, WealthTariff } from './tariff.js';

export const TG_TAX_YEARS = [2026] as const;
export type TgTaxYear = (typeof TG_TAX_YEARS)[number];

export interface TgYearParams {
  taxYear: TgTaxYear;
  income: Cited<IncomeTariff>;
  wealth: Cited<WealthTariff>;
  /** The cantonal multiplier, in hundredths of a percent of the einfache Steuer (109 % -> 10900). */
  multiplier: Cited<number>;
  amounts: TgAmounts;
  communes: Cited<readonly TgCommune[]>;
}

const PARAMS: Record<TgTaxYear, TgYearParams> = {
  2026: {
    taxYear: 2026,
    income: INCOME_2026,
    wealth: WEALTH_2026,
    multiplier: MULTIPLIER_2026,
    amounts: AMOUNTS_2026,
    communes: COMMUNES_2026,
  },
};

export function isTgTaxYear(year: number): year is TgTaxYear {
  return (TG_TAX_YEARS as readonly number[]).includes(year);
}

/** The constants of a Thurgau tax year; any other year fails closed. */
export function tgParamsFor(taxYear: number): TgYearParams {
  if (!isTgTaxYear(taxYear)) {
    throw new RangeError(
      `Thurgau tax year ${taxYear} is not supported: no official values for it.`,
    );
  }
  return PARAMS[taxYear];
}

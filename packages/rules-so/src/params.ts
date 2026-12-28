// Every constant of one Solothurn tax year, as the engine reads them, each cited (SPEC.md section 7).
// Tax year 2026: the income tariff and the indexed deductions (Steuerverordnung Nr. 20), the costs of
// work (Nr. 13), the wealth tariff, the personal tax and the other amounts (StG), the multipliers of
// the canton, the communes and the churches (the federal calculator, until the canton's own table can
// be had). No value is an estimate. Any other year fails closed.
import type { Cited } from '@taxpresso/rules-ch';
import { AMOUNTS_2026 } from './2026/amounts.js';
import { COMMUNES_2026 } from './2026/communes.js';
import { CANTONAL_RATE_2026, INCOME_2026, PERSONAL_2026, WEALTH_2026 } from './2026/tariffs.js';
import type { SoAmounts } from './amounts.js';
import type { SoCommune } from './communes.js';
import type { StepTariff } from './tariff.js';

export const SO_TAX_YEARS = [2026] as const;
export type SoTaxYear = (typeof SO_TAX_YEARS)[number];

export interface SoYearParams {
  taxYear: SoTaxYear;
  /** StG § 44 Abs. 1 as adjusted; Abs. 2 takes the rate of the income divided by 1.9. */
  incomeTariff: Cited<StepTariff>;
  wealthTariff: Cited<StepTariff>;
  /** The canton's Steuerfuss for natural persons, in percent of the whole State tax. */
  cantonalRate: Cited<number>;
  /** The canton's personal tax of every adult (§ 73), in centimes. */
  personal: Cited<number>;
  amounts: SoAmounts;
  communes: Cited<readonly SoCommune[]>;
}

const PARAMS: Record<SoTaxYear, SoYearParams> = {
  2026: {
    taxYear: 2026,
    incomeTariff: INCOME_2026,
    wealthTariff: WEALTH_2026,
    cantonalRate: CANTONAL_RATE_2026,
    personal: PERSONAL_2026,
    amounts: AMOUNTS_2026,
    communes: COMMUNES_2026,
  },
};

export function isSoTaxYear(year: number): year is SoTaxYear {
  return (SO_TAX_YEARS as readonly number[]).includes(year);
}

/** The constants of a Solothurn tax year; any other year fails closed. */
export function soParamsFor(taxYear: number): SoYearParams {
  if (!isSoTaxYear(taxYear)) {
    throw new RangeError(
      `Solothurn tax year ${taxYear} is not supported: no official values for it.`,
    );
  }
  return PARAMS[taxYear];
}

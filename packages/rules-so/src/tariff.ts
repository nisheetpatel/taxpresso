// Solothurn's tariffs as the law prints them (StG § 44 income, § 72 wealth): a rate for the first
// amount, a rate for each further amount, and from the end of the last step one rate on the whole
// amount ("Für Einkommen ab 319'900 Franken beträgt die Steuer 10.50% des gesamten Einkommens"). They
// give the whole State tax (ganze Steuer, § 5 Abs. 1), of which the canton, the commune and the church
// each levy their Steuerfuss in percent (§ 5 Abs. 2, § 253 Abs. 1).
import { mulDiv } from '@taxpresso/rules-ch';

export interface StepTariff {
  /** The rates' denominator: 10,000 for income (4.50 % is 450), 100,000 for wealth (1,25 ‰ is 125). */
  denominator: number;
  /** [width of the step in CHF, rate numerator]: "4.50% von den nächsten 4'100 Franken". */
  steps: readonly (readonly [number, number])[];
  /** From this amount in CHF, where the steps end, `whole` applies to the whole amount. */
  from: number;
  /** Rate numerator on the whole amount, from `from`. */
  whole: number;
}

/** The divisor of § 44 Abs. 2, in tenths: 1.9 for couples and parents, 1 for others. */
export type Divisor = 10 | 19;

/** Where the last step ends, in CHF. */
export const stepsTotal = (t: StepTariff) => t.steps.reduce((s, [width]) => s + width, 0);

/**
 * The tax on an amount in centimes, as a fraction: numerator over `denominator`, in centimes. Exact:
 * no rounding happens here. With the divisor 1.9, the rate of the amount divided by 1.9 on the whole
 * amount, which is the tariff with every step 1.9 times as wide: 1.9 x T(x / 1.9).
 */
export function tariffFraction(t: StepTariff, centimes: number, divisor: Divisor = 10): number {
  if (centimes <= 0) return 0;
  // A step in centimes: its width in CHF x 100 x 1 or 1.9.
  const wide = (chf: number) => chf * 10 * divisor;
  if (centimes >= wide(t.from)) return centimes * t.whole;
  let rest = centimes;
  let numerator = 0;
  for (const [width, rate] of t.steps) {
    const part = Math.min(rest, wide(width));
    numerator += part * rate;
    rest -= part;
    if (rest === 0) break;
  }
  return numerator;
}

/** The decimals of an income tax rate (VVStG § 4 Abs. 1: "auf sieben Dezimalstellen festgelegt"). */
export const RATE_DECIMALS = 7;

/** The rate of an income in percent, a whole number of its seventh decimal, to the nearest. */
export function incomeRate(t: StepTariff, centimes: number, divisor: Divisor): number {
  if (centimes <= 0) return 0;
  return mulDiv(
    [tariffFraction(t, centimes, divisor), 100, 10 ** RATE_DECIMALS],
    [t.denominator, centimes],
    1,
    'near',
  );
}

/** The whole State tax on a taxable income, in centimes: the income at its rate of seven decimals. */
export function incomeSimpleTax(t: StepTariff, centimes: number, divisor: Divisor): number {
  if (centimes <= 0) return 0;
  return mulDiv(
    [centimes, incomeRate(t, centimes, divisor)],
    [100, 10 ** RATE_DECIMALS],
    1,
    'near',
  );
}

/** The whole State tax on a taxable wealth, in centimes. */
export function wealthSimpleTax(t: StepTariff, centimes: number): number {
  return mulDiv([tariffFraction(t, centimes)], [t.denominator], 1, 'near');
}

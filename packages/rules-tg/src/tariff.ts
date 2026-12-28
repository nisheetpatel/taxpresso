// Thurgau's tariffs (StG § 37 and § 54; for 2026 the amounts of the ordinance on the cold
// progression, VAKP § 2): the einfache Steuer at 100 percent, by brackets, one tariff for everyone.
// Spouses in ungetrennter Ehe, and single parents who live with children they mainly support, pay the
// rate of half their taxable income on the whole income (§ 37 Abs. 2: Divisor 2).
//
// How the tax is found (the annex of the year, tg-2026-tariff-einfache-steuer p. 94, and the tax
// office's practice, tg-na-stp-37-1-einkommenssteuer ch. 4): the taxable income in whole hundreds of
// francs; with the divisor, half of it in whole hundreds again, the tariff's tax on it as a
// percentage to four decimals, times the whole income, to the nearest 5 Rappen (650'000 gives 325'000,
// 23'461.00, 7.2188 %, 46'922.20). scripts/tg-tariff.mjs --check runs this module against every row of
// the annex, 100 francs apart, for both columns; test/tariffs.test.ts keeps a sample with its page.
//
// Exact integers throughout: a rate in tenths of a percent times francs is tenths of centimes.
// No imports: scripts/tg-tariff.mjs reads this module with Node's type stripping.

export interface IncomeTariff {
  /**
   * [the bracket's width in CHF, its rate in tenths of a percent], from zero: [12_200, 0] is the
   * part free of tax, [2_400, 20] the 2 percent from 12,200 to 14,600.
   */
  brackets: readonly (readonly [number, number])[];
  /** The rate of what is above the brackets, in tenths of a percent (8 % -> 80). */
  topRate: number;
  /** What an income is divided by for the rate of couples and families (§ 37 Abs. 2). */
  divisor: number;
}

/** The brackets' tax on `chf` francs, in tenths of centimes (an integer). */
export function bracketTenths(f: IncomeTariff, chf: number): number {
  let left = Math.max(0, chf);
  let tenths = 0;
  for (const [width, rate] of f.brackets) {
    const part = Math.min(left, width);
    tenths += part * rate;
    left -= part;
    if (left <= 0) return tenths;
  }
  return tenths + left * f.topRate;
}

/** num / den centimes to the nearest 5 centimes, halves up. num >= 0. */
const nearest5 = (num: number, den: number) => Math.floor((2 * num + 5 * den) / (10 * den)) * 5;

export interface IncomeTariffTax {
  /** The einfache Steuer in centimes, a multiple of 5. */
  tax: number;
  /** The income that set the rate, in CHF: the taxable income, or half of it, in whole hundreds. */
  rateIncome: number;
  /** The rate applied, as a fraction: numerator / denominator (0 / 1 when no tax). */
  rate: { num: number; den: number };
}

/** The unit of a percentage to four decimals: 7.2188 % is 72,188 of them. */
const PERCENT_UNITS = 1_000_000;

/**
 * The einfache Steuer on a taxable income in centimes (whole hundreds of francs taken): by brackets,
 * or with splitting at the rate of half the income; to the nearest 5 Rappen.
 */
export function incomeTariffTax(
  f: IncomeTariff,
  taxableCentimes: number,
  splitting: boolean,
): IncomeTariffTax {
  const x = Math.floor(Math.max(0, taxableCentimes) / 10_000) * 100;
  if (!Number.isSafeInteger(x * 2 * PERCENT_UNITS)) throw new RangeError('Income too large.');
  if (!splitting) {
    const tenths = bracketTenths(f, x);
    return {
      tax: nearest5(tenths, 10),
      rateIncome: x,
      rate: x && tenths ? { num: tenths, den: x * 1000 } : { num: 0, den: 1 },
    };
  }
  const h = Math.floor(x / (100 * f.divisor)) * 100;
  const tenths = bracketTenths(f, h);
  if (!h || !tenths) return { tax: 0, rateIncome: h, rate: { num: 0, den: 1 } };
  // tenths / (h x 1000) as a percentage to four decimals, halves up; times x francs in centimes.
  const units = Math.floor((2 * tenths * 1000 + h) / (2 * h));
  return {
    tax: nearest5(x * units, PERCENT_UNITS / 100),
    rateIncome: h,
    rate: { num: units, den: PERCENT_UNITS },
  };
}

/** A rate as a percentage to four decimals, as the annex prints it: "4.7917". */
export function fourDecimals(rate: { num: number; den: number }): string {
  const units = Math.floor((2 * rate.num * PERCENT_UNITS + rate.den) / (2 * rate.den));
  return `${Math.floor(units / 10_000)}.${String(units % 10_000).padStart(4, '0')}`;
}

/** The wealth tax (StG § 54): per mille of the taxable wealth. */
export interface WealthTariff {
  /** The einfache Steuer in tenths of a per mille (1.1 per mille -> 11). */
  rate: number;
  /** The taxable wealth counts in whole steps of this many CHF. */
  step: number;
}

/** The einfache Steuer on a taxable wealth in centimes: in whole steps, at the rate. */
export function wealthTariffTax(
  w: WealthTariff,
  taxableCentimes: number,
): { tax: number; base: number } {
  const chf = Math.floor(Math.max(0, taxableCentimes) / 100);
  const base = Math.floor(chf / w.step) * w.step;
  // base CHF x rate tenths of a per mille = base x rate / 100 centimes; to the nearest 5.
  return { tax: nearest5(base * w.rate, 100), base: base * 100 };
}

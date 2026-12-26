// Neuchâtel's scales and the base tax they give (impôt de base, coefficient 1.00), which the
// canton's coefficient and the commune's then multiply (LCdir art. 3).
//
// Both scales are progressive by classes (LCdir art. 40bquater, 53): the tax the law states for the
// top of the class before, in whole francs, plus the class's rate on the part above. Married
// couples and single parents pay the rate of 52 % of their income or wealth (art. 40bquater al. 3,
// 53 al. 3): the scale's tax on that share, in whole CHF 100 (1,000 for wealth), over that share.
// The Service des contributions prints the result for every CHF 100 of income up to one million and
// every CHF 1,000 of wealth (ne-2025-tariff-revenu-pp, ne-2025-tariff-fortune-pp), to 5 centimes.
// scripts/ne-tariff.mjs --check compares every row and column with these rules: the 9,923 rows of
// income and the 950 of wealth are equal, except one the income scale lists in `printed`.
// The arithmetic is on whole numbers (BigInt where a product could pass 2^53).

export interface NeScale {
  /** What the rates are parts of: a rate of 114,840 over 1,000,000 is 11.484 %. */
  denominator: number;
  /** The taxable amount counts in whole steps of this many francs. */
  step: number;
  /** The classes: [CHF from which it applies, the tax there in CHF, the rate on the part above]. */
  classes: readonly (readonly [number, number, number])[];
  /** Married couples and single parents: the rate of this share, in basis points. */
  familyShareBp: number;
  /** The printed table's last row, in CHF. */
  lastRow: number;
  /**
   * Rows whose printed tax isn't what the scale gives: [CHF, column, centimes printed]. The table
   * is the canton's own, so its figure is the one applied.
   */
  printed: readonly (readonly [number, 'single' | 'family', number])[];
}

/** A fraction of whole numbers. */
interface Rate {
  num: bigint;
  den: bigint;
}

/** num / den to the nearest 5, halves up, for whole numbers above zero. */
const nearest5 = (num: bigint, den: bigint) => Number((2n * num + 5n * den) / (10n * den)) * 5;

/** The taxable amount in whole steps, in CHF (art. 40bquater al. 4, 53 al. 4). */
export const inSteps = (scale: NeScale, centimes: number) =>
  Math.floor(Math.max(0, centimes) / (scale.step * 100)) * scale.step;

/** The scale's tax at an amount in CHF, in parts of a franc: francs x denominator. */
function taxParts(scale: NeScale, chf: number): bigint {
  let parts = 0n;
  for (const [from, tax, rate] of scale.classes) {
    // The top of a class still belongs to it: 10,300 pays 1.98 % of its last part (table p. 1).
    if (chf <= from) break;
    parts = BigInt(tax) * BigInt(scale.denominator) + BigInt(chf - from) * BigInt(rate);
  }
  return parts;
}

/** The amount whose rate applies, in centimes: the amount itself, or a family's share of it. */
export function rateAmount(scale: NeScale, taxable: number, family: boolean): number {
  const chf = inSteps(scale, taxable);
  if (!family) return chf * 100;
  return inSteps(scale, Math.floor((chf * 100 * scale.familyShareBp) / 10_000)) * 100;
}

/** The rate at a taxable amount: the tax of the amount that sets it, over that amount. */
export function rateOf(scale: NeScale, taxable: number, family: boolean): Rate {
  const at = rateAmount(scale, taxable, family) / 100;
  if (at <= 0) return { num: 0n, den: 1n };
  return { num: taxParts(scale, at), den: BigInt(at) * BigInt(scale.denominator) };
}

/** A rate in ten-thousandths of a percent, as the tables print it (8.9819 % -> 89,819). */
export const rounded = (r: Rate) => Number((2n * r.num * 1_000_000n + r.den) / (2n * r.den));

/** A taxable amount in centimes at a rate, in whole steps, to the nearest 5 centimes. */
export function taxAt(scale: NeScale, rate: Rate, taxable: number): number {
  return nearest5(BigInt(inSteps(scale, taxable)) * 100n * rate.num, rate.den);
}

/** The base tax on a taxable income or wealth in centimes, as the canton's table prints it. */
export function baseTax(scale: NeScale, taxable: number, family: boolean): number {
  const chf = inSteps(scale, taxable);
  const column = family ? 'family' : 'single';
  const row = scale.printed.find(([c, k]) => c === chf && k === column);
  return row ? row[2] : taxAt(scale, rateOf(scale, taxable, family), taxable);
}

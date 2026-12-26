// Jura's tax from its unit scales: the unit tax times a rate (quotité, in hundredths), the State's
// or a commune's (LI art. 2), to the nearest 5 centimes as the canton's tables print it
// (ju-2026-tariff p. 1 to 3, every row compared in test/tariffs.test.ts).
import { roundTo, type BracketScale } from '@taxpresso/rules-ch';

/** Taxable income in whole CHF 100, taxable wealth in whole CHF 1,000 (LI art. 150), in centimes. */
export const wholeHundreds = (centimes: number) => floorTo(centimes, 10_000);
export const wholeThousands = (centimes: number) => floorTo(centimes, 100_000);
const floorTo = (centimes: number, step: number) => Math.floor(Math.max(0, centimes) / step) * step;

/** The unit tax times `rate` hundredths, on an amount already rounded down. */
function taxAt(scale: BracketScale, centimes: number, rate: number): number {
  let unit = 0;
  let previous = 0;
  for (const [upperChf, perUnit] of scale.brackets) {
    const upper = Math.min(centimes, upperChf * 100);
    if (upper > previous) unit += (upper - previous) * perUnit;
    previous = upper;
  }
  const exact = unit * rate;
  if (!Number.isSafeInteger(2 * exact)) throw new RangeError('Amount too large.');
  return roundTo(exact, scale.denominator * 100, 5);
}

/** The tax on a taxable income in centimes, at a quotité in hundredths. */
export const incomeTax = (scale: BracketScale, taxable: number, rate: number) =>
  taxAt(scale, wholeHundreds(taxable), rate);

/** The tax on taxable wealth in centimes: none under the scale's start (LI art. 48 al. 2). */
export function wealthTax(
  scale: BracketScale & { from: number },
  taxable: number,
  rate: number,
): number {
  const wealth = wholeThousands(taxable);
  return wealth < scale.from * 100 ? 0 : taxAt(scale, wealth, rate);
}

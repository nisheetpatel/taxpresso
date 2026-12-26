// A lump-sum tariff in steps, as several cantons' laws print it: "0.65 % for the first 55,400, 0.90 %
// for the next 55,400, ..., 2.00 % above" (Bern, both Basels, Lucerne, Fribourg). Exact: nothing is
// rounded here. In words, only the steps the amount reaches.
import { chf, percent } from '../core/calc.js';
import { inEach } from '../core/text.js';
import type { Text } from '../core/types.js';

export interface LumpSumTariff {
  /** [width of the step in CHF, rate in hundredths of a percent]. */
  steps: readonly (readonly [number, number])[];
  /** The rate of everything above the last step. */
  above: number;
}

export interface TariffTax {
  /** The tax in ten-thousandths of a centime: divide by 10,000. */
  numerator: number;
  /** "CHF 27'700 x 0.65 % + CHF 22'300 x 0.85 %". */
  how: Text;
}

/** The tariff's tax on an amount in centimes. */
export function lumpSumTariff(t: LumpSumTariff, centimes: number): TariffTax {
  const pieces: [number, number][] = [];
  let rest = Math.max(0, centimes);
  for (const [width, rate] of t.steps) {
    const part = Math.min(rest, width * 100);
    if (part > 0) pieces.push([part, rate]);
    rest -= part;
  }
  if (rest > 0) pieces.push([rest, t.above]);
  return {
    numerator: pieces.reduce((s, [amount, rate]) => s + amount * rate, 0),
    how: inEach((l) =>
      pieces.length
        ? pieces.map(([amount, rate]) => `${chf(amount)} x ${percent(rate, l)}`).join(' + ')
        : chf(0),
    ),
  };
}

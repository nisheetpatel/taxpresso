// The income scales of Valais, the canton's (LF art. 32) and the communes' (art. 178), and the
// wealth scale both use (art. 60).
//
// Income: a table of classes at 100 % gives a rate at the top of each class; between two of them the
// rate is on a straight line, fractions under CHF 100 dropped (art. 32 al. 2, art. 178 al. 2). When
// prices rise, the classes move up and the rates stay (art. 32 al. 4, art. 178 al. 5): the canton
// states its indexation in percent, each commune its own.
//
// How the indexation is read: annex 1 of the law prints the canton's table at 170 %
// (vs-2026-law-loi-fiscale p. 204 and 205). Its 22 rates and 20 of its 22 taxes come out by dividing
// the income by 1.10 for each full step of 10 % and by the rest, dropping the decimals each time,
// then reading the table at 100 %: so 170 % is 1.1 seven times (5'000 becomes 9'700), and 173 % that
// x 1.03. Two rows print something else: CHF 155'800 (12.9938 for 12.9922) and CHF 175'300 (5
// centimes less); docs/sources/vs/NOTES.md. The federal calculator drops the decimals once only: its
// base tax differs from this one by less than a franc (test/estv-golden.test.ts).
import { mulDiv, roundTo } from '@taxpresso/rules-ch';

export interface IncomeScale {
  /** [top of the class at 100 % in CHF, rate in ten thousandths of a percent]. */
  classes: readonly (readonly [number, number])[];
}

/** A rate table and its indexation in percent, 100 to 199. */
export interface IndexedScale extends IncomeScale {
  index: number;
}

/** The taxable income in whole CHF 100, in francs. */
export const wholeHundreds = (centimes: number) => Math.floor(Math.max(0, centimes) / 10_000) * 100;

/** An income in francs brought back to the table at 100 %, the decimals dropped at each step. */
export function toBase(chf: number, index: number): number {
  let v = chf;
  for (let i = 0; i < Math.floor((index - 100) / 10); i += 1) v = Math.floor((v * 100) / 110);
  return Math.floor((v * 100) / (100 + ((index - 100) % 10)));
}

/** The exact rate at an income in whole francs, as [n, d]: n / d ten thousandths of a percent. */
function rateAt(s: IndexedScale, chf: number): readonly [number, number] {
  const x = toBase(chf, s.index);
  const first = s.classes[0]!;
  if (x <= first[0]) return [first[1], 1];
  for (let i = 1; i < s.classes.length; i += 1) {
    const [a, ra] = s.classes[i - 1]!;
    const [b, rb] = s.classes[i]!;
    if (x <= b) return [ra * (b - a) + (rb - ra) * (x - a), b - a];
  }
  return [s.classes.at(-1)![1], 1];
}

/** The rate as annex 1 prints it, to four decimals, in ten thousandths of a percent. */
export function incomeRate(s: IndexedScale, chf: number): number {
  const [n, d] = rateAt(s, chf);
  return roundTo(n, d, 1);
}

/** The tax by an income scale on a taxable income in centimes, before rounding, as [n, d]. */
export function incomeTaxExact(s: IndexedScale, centimes: number): readonly [number, number] {
  const chf = wholeHundreds(centimes);
  const [n, d] = rateAt(s, chf);
  return [mulDiv([chf, n], [100], 1, 'near'), d * 100];
}

/** The tax by an income scale on a taxable income in centimes, to 5 centimes, as annex 1 prints it. */
export function incomeTax(s: IndexedScale, centimes: number): number {
  const chf = wholeHundreds(centimes);
  const [n, d] = rateAt(s, chf);
  return mulDiv([chf, n], [d, 10_000], 5, 'near');
}

export interface WealthScale {
  /** [top of the class in CHF (Infinity for the last), rate in hundredths of a per mille]. */
  classes: readonly (readonly [number, number])[];
}

/** The taxable wealth in whole CHF 1'000, in centimes. */
export const wholeThousands = (centimes: number) =>
  Math.floor(Math.max(0, centimes) / 100_000) * 100_000;

/** The rate of the class a wealth falls in, on the whole of it, in hundredths of a per mille. */
export function wealthRate(s: WealthScale, centimes: number): number {
  const x = wholeThousands(centimes);
  if (x === 0) return 0;
  return s.classes.find(([top]) => x <= top * 100)![1];
}

/** The tax by the wealth scale, to 5 centimes. */
export const wealthTax = (s: WealthScale, centimes: number) =>
  roundTo(wholeThousands(centimes) * wealthRate(s, centimes), 100_000, 5);

// Whether a tax year is over (docs/design/tax-years.md): derived from today's date, never stored.
import { CURRENT_TAX_YEAR } from './config.js';

// Set by vitest.config.ts only, so the tests read the same on any day. No build defines it: a
// release always reads the computer's own date.
declare const __TAXPRESSO_TODAY__: string | undefined;

const two = (n: number) => String(n).padStart(2, '0');

/** Today on this computer, as YYYY-MM-DD: the local date, not UTC's (a payment on New Year's Eve). */
export const isoToday = (): string => {
  if (typeof __TAXPRESSO_TODAY__ === 'string') return __TAXPRESSO_TODAY__;
  const now = new Date();
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

/** The last day of a tax year: what is paid in by then counts for it. */
export const lastDayOf = (taxYear: number): string => `${taxYear}-12-31`;

/**
 * A tax year whose 31 December has passed. What had to be done before (paying into 3a, a pension
 * fund buy-in, a 3a catch-up) can't be done for it anymore: what is paid now counts for the year it
 * is paid in (ch-na-law-opp3 p. 6, art. 7 al. 1, "par année"). Its return is still to be prepared.
 */
export function isYearOver(taxYear: number, today: string): boolean {
  return today > lastDayOf(taxYear);
}

/** The year whose tax a payment made today counts for. */
export const payingYear = (today: string): number => Number(today.slice(0, 4));

/**
 * A year before the one this release prepares: its return rests on its documents, so rough incomes
 * are not taken there. The year prepared keeps them after its 31 December, until they are in.
 */
export const isEarlierYear = (taxYear: number): boolean => taxYear < CURRENT_TAX_YEAR;

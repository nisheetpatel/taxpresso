// The Solothurn deduction rules with a cap, a floor or a threshold, as small pure functions on
// centimes, each tested against the wording of the law and its ordinances. The flat-share, meal and
// donation rules are every canton's (packages/rules-ch, core/rules.ts).
import { roundFranc, roundTo } from '@taxpresso/rules-ch';

export {
  donationDeduction,
  flatProfessional as flatShare,
  mealsDeduction,
  pillar3aCapWithoutFund,
} from '@taxpresso/rules-ch';

/** Driving to work when public transport can't be used: there and back each day, per km, to the franc. */
export function drivingCost(
  kmOneWay: number,
  days: number,
  rate: number,
): { km: number; cost: number } {
  const km = Math.max(0, kmOneWay) * 2 * Math.max(0, days);
  return { km, cost: roundFranc(km * rate) };
}

/**
 * Medical and accident costs (StG § 41 Abs. 1 Bst. k): the part above 5 % of the net income. `base`
 * is the income after the other deductions, before these costs and the donations.
 */
export function medicalDeduction(costs: number, base: number, thresholdBp: number) {
  const threshold = roundFranc(Math.max(0, base) * thresholdBp, 10_000);
  return { threshold, deduction: Math.max(0, costs - threshold) };
}

/** Both spouses earn (StG § 41 Abs. 1 Bst. c): the amount, off the lower earned income. */
export const twoEarnerDeduction = (lower: number, amount: number) =>
  Math.max(0, Math.min(amount, lower));

/**
 * Pensioners with a low income (StG § 43 Abs. 1 Bst. f, VVStG § 25): one franc for each franc the net
 * income falls short of the limit, up to the maximum.
 */
export const pensionerDeduction = (netIncome: number, limit: number, max: number) =>
  Math.min(max, Math.max(0, limit - Math.max(0, netIncome)));

/** A tax to 5 centimes, halves up (law.ts, taxRounding). */
export const round5 = (num: number, den = 1) => roundTo(num, den, 5);

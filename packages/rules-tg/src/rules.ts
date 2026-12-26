// The Thurgau deduction rules with a cap, a floor, an excess or a scale, as small pure functions on
// centimes, each tested against the rule as the law, the ordinances or the tax office's practice
// state it.
import { roundFranc, shareFranc } from '@taxpresso/rules-ch';
import type { CarStep, TgAmounts } from './amounts.js';
import type { ChildBand } from './types.js';

/**
 * Other professional costs: a share of the net salary, at least the minimum, at most the maximum
 * (BKV § 4a: 3 percent, at least Fr. 2,000 and at most Fr. 4,000). Never more than the salary: the
 * costs of a job don't exceed what it pays.
 */
export function otherFlat(net: number, p: { rateBp: number; min: number; max: number }): number {
  if (net <= 0) return 0;
  return Math.min(net, p.max, Math.max(p.min, shareFranc(net, p.rateBp)));
}

/**
 * Side jobs: the share of their net income together, at least the minimum, at most the maximum, and
 * never more than that income (BKV § 4b; StP 29 Nr. 18 ch. 2.1 and 2.3).
 */
export const sideJobFlat = otherFlat;

/**
 * A car or a motorbike when public transport can't be used: the km there and back each working day,
 * at the rates per km of the yearly distance, to the franc (StP 29 Nr. 3: 8,000 km cost 3,000 x 0.60
 * + 2,000 x 0.50 + 3,000 x 0.40 = 4,000).
 */
export function vehicleCost(kmOneWay: number, days: number, steps: readonly CarStep[]): number {
  let left = Math.max(0, kmOneWay) * 2 * Math.max(0, days);
  let from = 0;
  let cost = 0;
  for (const s of steps) {
    const here = s.km === null ? left : Math.min(left, s.km - from);
    cost += here * s.perKm;
    left -= here;
    from = s.km ?? from;
    if (left <= 0) break;
  }
  return roundFranc(cost);
}

/** The most that counts for insurance premiums and savings interest (StG § 34 Abs. 1 Ziff. 9). */
export function insuranceCap(
  p: TgAmounts['insurance']['value'],
  married: boolean,
  children: number,
): number {
  return (married ? p.married : p.other) + Math.round(children * p.perChild);
}

/**
 * Donations: none up to the minimum in the year, all of them above it, at most the fixed maximum or
 * the share of the net income, whichever is more (StG § 34 Abs. 1 Ziff. 11; StP 34 Nr. 23 ch. 2.2).
 */
export function donations(
  gifts: number,
  netIncome: number,
  p: TgAmounts['donations']['value'],
): { cap: number; deduction: number } {
  const cap = Math.max(p.max, shareFranc(Math.max(0, netIncome), p.shareBp));
  return { cap, deduction: gifts > p.over ? Math.min(gifts, cap) : 0 };
}

/**
 * Childcare: a share of the proven costs (the rest is the child's keep), at most the maximum per
 * child (StV § 11c; StP 34 Nr. 24 ch. 3.2).
 */
export function childcareDeduction(
  paid: number,
  p: { shareBp: number; max: number },
  weight = 1,
): { counted: number; cap: number; deduction: number } {
  const counted = shareFranc(paid, p.shareBp);
  const cap = roundFranc(p.max * weight);
  return { counted, cap, deduction: Math.min(counted, cap) };
}

/** The child deduction of one child, by its age and training (StG § 36 Abs. 2 Ziff. 1; VAKP § 1). */
export function childDeduction(band: ChildBand, p: TgAmounts['child']['value']): number {
  if (band === 'training_20') return p.trainingFrom20;
  return band === 'minor_training' || band === 'training' ? p.training : p.base;
}

/** Under 18 on 31 December: the wealth deduction and the tax credit are for minors. */
export const isMinor = (band: ChildBand): boolean =>
  band === 'under16' || band === 'minor' || band === 'minor_training';

/**
 * The deduction of one person at the AHV age, unable to work or widowed: it goes down by a step for
 * every full step of net income above the limit (StG § 36 Abs. 2 Ziff. 3; the table of StP 36 Nr. 4
 * ch. 2.2: up to 17,899 francs 4,200, from 17,900 to 18,899 francs 4,000).
 */
export function oldDeduction(
  netIncome: number,
  married: boolean,
  p: TgAmounts['old']['value'],
): number {
  const above = netIncome - (married ? p.aboveMarried : p.aboveOther);
  return Math.max(0, p.amount - p.less * Math.max(0, Math.floor(above / p.step)));
}

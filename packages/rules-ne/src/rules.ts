// The Neuchâtel deduction rules with a cap, a floor or a taper, as small pure functions on
// centimes, each tested against the canton's tables (ne-2026-guide-depart-deces-pp,
// ne-2025-guide-instructions-generales-pp) or the rule as the law states it.
import { flatProfessional, roundFranc } from '@taxpresso/rules-ch';
import type { FlatShare, NeAmounts, Tapered } from './amounts.js';

/**
 * 7.1, modest income: the whole amount while the base is at most the limit, then the cut for each
 * whole step above it, never below zero. The canton's table prints 27,000: 2,000, 28,000: 1,900, and
 * its worked example counts 16 tranches for the 16,300 francs above 26,000
 * (ne-2026-guide-depart-deces-pp p. 5 and 6): a tranche that isn't full doesn't count.
 */
export function tapered(p: Tapered, base: number): number {
  if (base <= p.limit) return p.amount;
  return Math.max(0, p.amount - Math.floor((base - p.limit) / p.step) * p.cut);
}

/**
 * 6.4, a car when public transport can't be used: there and back each day, each km at the rate of
 * its band of the year's mileage, to the franc (RELCdir art. 27 al. 4).
 */
export function carCost(
  kmOneWay: number,
  days: number,
  bands: readonly (readonly [number, number])[],
): number {
  const km = Math.max(0, kmOneWay) * 2 * Math.max(0, days);
  let cost = 0;
  let from = 0;
  for (const [upTo, perKm] of bands) {
    if (km <= from) break;
    cost += (Math.min(km, upTo) - from) * perKm;
    from = upTo;
  }
  return roundFranc(cost);
}

/** A yearly amount for `days` of a full year of `yearDays` working days, to the franc. */
export function prorated(perYear: number, days: number, yearDays: number): number {
  return roundFranc(perYear * Math.min(Math.max(0, days), yearDays), yearDays);
}

/**
 * 6.4, other professional costs: 3 % of the net salary, at least 2,000 and at most 4,000, and 10 %
 * of a net salary under 20,000 (ne-2026-guide-depart-deces-pp p. 4).
 */
export function otherCostsFlat(net: number, p: NeAmounts['professionalFlat']['value']): number {
  if (net < p.lowSalary) return roundFranc(Math.max(0, net) * p.lowRateBp, 10_000);
  return flatProfessional(net, p);
}

/**
 * 6.5, a side job: 20 % of its net salary, at least 800 but never more than the salary, at most
 * 2,400 (ne-2025-guide-instructions-generales-pp p. 40).
 */
export function sideJobFlat(net: number, p: FlatShare): number {
  return Math.max(0, Math.min(net, flatProfessional(net, p)));
}

/** 6.9, both spouses work: a share of the lower income from work, to the franc, at most `max`. */
export function twoEarnerDeduction(lowerLeft: number, p: NeAmounts['twoEarner']['value']): number {
  return Math.min(p.max, roundFranc(Math.max(0, lowerLeft) * p.rateBp, 10_000));
}

// The Valais deduction rules with a table, a taper or a choice, as small pure functions on centimes,
// each tested against the canton's table of the year (vs-2026-deductions-forfaitaires p. 1), the law's
// words or the guide's (vs-2025-guide-declaration).
import { roundFranc, roundTo, shareFranc } from '@taxpresso/rules-ch';
import type { VsAmounts } from './amounts.js';

/**
 * Annex 5, 1, a car when public transport can't be used: there and back each day, at the rate of the
 * year's mileage (75 ct up to 15'000 km, 65 up to 17'500...). The guide's table doesn't say whether
 * the lower rate is for all the km or for those above only: all of them here, which deducts less.
 * Undefined above the last band: the guide has no rate.
 */
export function carCost(
  kmOneWay: number,
  days: number,
  bands: readonly (readonly [number, number])[],
): { km: number; rate: number; cost: number; first: boolean } | undefined {
  const km = Math.max(0, kmOneWay) * 2 * Math.max(0, days);
  const at = bands.findIndex(([upTo]) => km <= upTo);
  if (at < 0) return undefined;
  const rate = bands[at]![1];
  return { km, rate, cost: roundFranc(km * rate), first: at === 0 };
}

/** A side job's flat costs: 20 % of its net salary, between a minimum and a maximum, never above it. */
export function sideJobFlat(net: number, p: { rateBp: number; min: number; max: number }): number {
  if (net <= 0) return 0;
  return Math.min(net, p.max, Math.max(p.min, shareFranc(net, p.rateBp)));
}

/** 1800: 1 per mille of the accounts and securities, at most the maximum, to the franc. */
export const securitiesFlat = (
  value: number,
  p: { perMille: number; max: number },
  days = 360,
): number => Math.min(p.max, roundTo(Math.max(0, value) * p.perMille * days, 360_000, 100));

/** 1720: private debt interest up to the income from wealth plus a fixed amount. */
export function debtInterestDeduction(paid: number, wealthIncome: number, extra: number) {
  const cap = Math.max(0, wealthIncome) + extra;
  return { cap, deduction: Math.min(paid, cap) };
}

/** 2510: one child's amount by its age; `weight` 0.5 for a child shared half and half. */
export function childAmount(
  c: VsAmounts['child']['value'],
  band: 'under6' | 'from6' | 'from16',
  weight: 1 | 0.5,
): number {
  return Math.round(c[band] * weight);
}

/**
 * 2510, the supplement from the third child on: one amount for each child after the second. With
 * children counted in full and by half, the documents don't say which are the third and after: the
 * ones counted least here, which deducts less.
 */
export function fromThird(c: VsAmounts['child']['value'], weights: readonly number[]): number {
  const extra = [...weights].sort((a, b) => a - b).slice(0, Math.max(0, weights.length - 2));
  return extra.reduce((s, w) => s + Math.round(c.fromThird * w), 0);
}

/** LF art. 32 al. 3 let. b: the deduction for a modest net taxable income, by the canton's table. */
export function modestIncome(
  table: readonly (readonly [number, number])[],
  netTaxable: number,
): number {
  if (netTaxable <= 0) return 0;
  const amount = table.find(([top]) => netTaxable <= top)?.[1] ?? 0;
  return Math.min(netTaxable, amount);
}

/** LF art. 32 al. 3 let. d: the deduction of an AVS pensioner living alone, after let. b. */
export function pensionerAlone(
  p: VsAmounts['pensionerAlone']['value'],
  income: number,
  taxableWealth: number,
): number {
  if (income <= 0 || taxableWealth >= p.wealthUnder) return 0;
  const amount = p.steps.find(([top]) => income <= top)?.[1] ?? 0;
  return Math.min(income, amount);
}

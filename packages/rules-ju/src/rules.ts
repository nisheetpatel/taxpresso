// The Jura deduction rules with a cap, a threshold or a taper, as small pure functions on centimes,
// each tested against the worked examples and tables of the guide (test/rules.test.ts).
import { flatProfessional, roundFranc, shareFranc } from '@taxpresso/rules-ch';
import type { FlatShare, JuAmounts } from './amounts.js';

/**
 * 500, a car when public transport can't be used: there and back each working day, the whole
 * distance of the year at the rate of its band (guide p. 54: "On déduira Fr. –.70 par kilomètre si
 * le déplacement au lieu de travail représente moins de 7’999 kilomètres par année").
 */
export function carCost(
  kmOneWay: number,
  days: number,
  bands: readonly (readonly [number, number])[],
): number {
  const km = carKm(kmOneWay, days);
  return roundFranc(km * carRate(km, bands));
}

export const carKm = (kmOneWay: number, days: number) =>
  Math.max(0, kmOneWay) * 2 * Math.max(0, days);

export const carRate = (km: number, bands: readonly (readonly [number, number])[]): number =>
  (bands.find(([below]) => km < below) ?? bands.at(-1)!)[1];

/** 500, general costs: the year's amount in proportion to the work rate, in percent (p. 54). */
export const generalCosts = (perYear: number, workRate: number): number =>
  roundFranc(perYear * Math.min(100, Math.max(0, workRate)), 100);

/** A yearly amount for `days` of a full year of `yearDays` working days, to the franc. */
export function prorated(perYear: number, days: number, yearDays: number): number {
  return roundFranc(perYear * Math.min(Math.max(0, days), yearDays), yearDays);
}

/** 500, a side job: a share of its net income between a minimum and a maximum, never above it. */
export function sideJobFlat(net: number, p: FlatShare): number {
  return Math.max(0, Math.min(net, flatProfessional(net, p)));
}

/**
 * 525, the most that premiums and interest on savings may count for. `children` (up to 18) and
 * `young` (in training) may be halves: parents taxed apart who share the child (guide p. 11, 12).
 */
export function insuranceMaximum(
  p: JuAmounts['insurance']['value'],
  h: { married: boolean; notContributing: number; children: number; young: number },
): number {
  return roundFranc(
    (h.married ? p.married : p.other) +
      h.notContributing * p.notContributing +
      h.children * p.child +
      h.young * p.young,
  );
}

/** 670, the income that decides the pensioners' deduction (guide p. 36 to 38). */
export function pensionerIncome(
  p: JuAmounts['pensioner']['value'],
  h: { income: number; excess: number; taxableWealth: number; married: boolean },
): number {
  const free = h.married ? p.wealthFreeMarried : p.wealthFreeOther;
  return h.income + h.excess + shareFranc(Math.max(0, h.taxableWealth - free), p.wealthBp);
}

/** 670, the deduction for that income: the guide's table, in whole CHF 100 (p. 37). */
export function pensionerDeduction(
  p: JuAmounts['pensioner']['value'],
  income: number,
  married: boolean,
  pensions: 1 | 2,
): number {
  const whole = pensions === 2 ? p.two : p.one;
  const above = hundreds(income) - (married ? p.limitMarried : p.limitOther);
  const steps = Math.max(0, Math.ceil(above / p.step));
  return Math.max(0, hundreds(whole - steps * p.cut));
}

const hundreds = (centimes: number) => Math.floor(centimes / 10_000) * 10_000;

// A year of arrival from abroad or of departure abroad in Neuchâtel: what its documents say, for the
// two runs of packages/rules-ch (core/part-year.ts).
//
// The law (LCdir art. 112 to 120) and the canton's guide for departures and deaths
// (ne-2026-guide-depart-deces-pp p. 2): the income and wealth of the period only, the flat and the
// social deductions in proportion to it, its rate from what comes periodically, converted to twelve
// months. Its worked example (p. 6, 180 days) shows what is cut and what is not: the minimum of the
// professional costs (CHF 2,000) and the maximum of the insurance premiums stay whole, although the
// regulation asks to reduce the flat amount for part of the year (RELCdir art. 29 al. 2); the
// example is the later, more precise text, so it is followed. The deduction for a modest income and
// the one per child are the full year's for the days (p. 5 and 6), the rebate per child is in
// proportion of the taxable income to the income of the rate (guide p. 51).
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { NeuchatelCantonal } from './canton.js';
import type { NeYearParams } from './params.js';

const LAW = 'ne-na-law-lcdir';
const GUIDE = 'ne-2026-guide-depart-deces-pp';

export const NE_PART_YEAR: PartYearLaw<NeuchatelCantonal> = {
  name: {
    en: 'The canton of Neuchâtel',
    fr: 'Le canton de Neuchâtel',
    de: 'Der Kanton Neuenburg',
    it: 'Il Canton Neuchâtel',
  },
  rateTerm: 'revenu déterminant le taux',
  sources: {
    income: `${LAW} art. 114 al. 3 and 4 (p. 58); ${GUIDE} p. 2 and 6`,
    social: `${LAW} art. 118 al. 2 (p. 58); ${GUIDE} p. 2 and 5`,
    limits: `${GUIDE} p. 2 and 6; ${LAW} art. 114 al. 4 (p. 58)`,
    wealth: `${LAW} art. 119 al. 1 and 3 (p. 58 and 59); ${GUIDE} p. 2 and 6`,
    arrival: 'ne-2025-guide-instructions-generales-pp p. 10',
    departure: `${GUIDE} p. 2`,
  },
  limitsSpelledOut: true,
  daysSpelledOut: true,
  debtInterest: `${GUIDE} p. 6`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function nePeriodParams(P: NeYearParams, py: PartYear): NeYearParams {
  const A = P.amounts;
  const { limits } = NE_PART_YEAR.sources;
  /** A yearly number of days or kilometres, in proportion. */
  const count = (n: number) => Math.round((n * py.days) / 360);
  return {
    ...P,
    amounts: {
      ...A,
      bikePerYear: forPeriod(A.bikePerYear, py, limits, (v, d) => d(v)),
      vehicle: forPeriod(A.vehicle, py, limits, (v) => ({
        ...v,
        car: v.car.map(([km, ct]) => [Number.isFinite(km) ? count(km) : km, ct] as const),
      })),
      yearDays: forPeriod(A.yearDays, py, limits, count),
      meals: forPeriod(A.meals, py, limits, (v, d) => ({
        ...v,
        perYear: d(v.perYear),
        halfPerYear: d(v.halfPerYear),
      })),
      // The minimum and the maximum stay whole, as in the guide's example (p. 6); what counts as a
      // low salary is a yearly amount.
      professionalFlat: forPeriod(A.professionalFlat, py, limits, (v, d) => ({
        ...v,
        lowSalary: d(v.lowSalary),
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => ({ ...v, max: d(v.max) })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
    },
  };
}

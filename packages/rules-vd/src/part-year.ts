// A year of arrival from abroad or of departure abroad in Vaud (assujettissement inférieur à une
// année): what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (LI): the tax is levied on the income of the period, the social deductions in proportion
// (art. 79 al. 1); for the rate, income and deductions of a periodic kind are taken for a full year,
// what is not periodic never (al. 2 and 3); wealth at the end of the year or of the liability, its tax
// in proportion (art. 82 al. 1 and 3). The 2025 law says the same (vd-2025-law-li p. 38 and 39).
//
// The guide (vd-2025-guide p. 6 to 8): salary, replacement income and pensions of any kind are
// periodic; a bonus, dividends and yearly interest are not; its worked example (arrival on 1 March)
// converts by months of 30 days (300 days) and gives the wealth tax for 300 days.
//
// The social deductions of the law's chapter IV (housing, art. 39; modest taxpayers, art. 42; the
// supplement for couples and single parents, art. 42a) depend on the net income: for the period they
// are the full year's in proportion to the days (yearShare in ./compute.ts). The other yearly
// amounts ("par année", art. 37) are reduced to the days as the periodic costs they limit; neither
// the law nor the guide names them one by one, so the result says it. Not reduced: pillar 3a (the
// federal yearly maximum), training, party payments, the 50'000 of the debt interest, the minimum of
// the donations.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { VaudCantonal } from './canton.js';
import type { VdYearParams } from './params.js';

const LAW = 'vd-2026-law-li';
const GUIDE = 'vd-2025-guide';

export const VD_PART_YEAR: PartYearLaw<VaudCantonal> = {
  name: {
    en: 'The canton of Vaud',
    fr: 'Le canton de Vaud',
    de: 'Der Kanton Waadt',
    it: 'Il Canton Vaud',
  },
  rateTerm: 'revenu déterminant pour le taux',
  sources: {
    income: `${LAW} art. 79 al. 1 to 3 (p. 39); ${GUIDE} p. 6 and 7`,
    social: `${LAW} art. 79 al. 1 (p. 39)`,
    limits: `${LAW} art. 79 al. 2 (p. 39)`,
    wealth: `${LAW} art. 82 al. 1 and 3 (p. 40); ${GUIDE} p. 7`,
    arrival: `${GUIDE} p. 6 and 7`,
    departure: `${GUIDE} p. 8`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: true,
  benefits: `${GUIDE} p. 6`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.rent ? { rent: year(c.rent) } : {}),
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function vdPeriodParams(P: VdYearParams, py: PartYear): VdYearParams {
  const A = P.amounts;
  const { limits } = VD_PART_YEAR.sources;
  /** A yearly number of days or kilometres, in proportion. */
  const count = (n: number) => Math.round((n * py.days) / 360);
  return {
    ...P,
    amounts: {
      ...A,
      publicTransport: A.publicTransport
        ? forPeriod(A.publicTransport, py, limits, (v, d) => ({ ...v, byKm: v.byKm.map(d) }))
        : null,
      otherTransport: A.otherTransport
        ? forPeriod(A.otherTransport, py, limits, (v, d) => ({
            ...v,
            bikePerYear: d(v.bikePerYear),
          }))
        : null,
      car: forPeriod(A.car, py, limits, (v) => ({ ...v, kmLimit: count(v.kmLimit) })),
      yearDays: forPeriod(A.yearDays, py, limits, count),
      meals: forPeriod(A.meals, py, limits, (v, d) => ({
        perYear: d(v.perYear),
        halfPerYear: d(v.halfPerYear),
      })),
      professionalFlat: forPeriod(A.professionalFlat, py, limits, (v, d) => ({
        ...v,
        min: d(v.min),
        max: d(v.max),
      })),
      sideJobFlat: forPeriod(A.sideJobFlat, py, limits, (v, d) => ({
        ...v,
        min: d(v.min),
        max: d(v.max),
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      insurance: forPeriod(A.insurance, py, limits, (v, d, each) => ({
        ...v,
        single: d(v.single),
        married: d(v.married),
        perChild: each(v.perChild),
      })),
      savingsInterest: forPeriod(A.savingsInterest, py, limits, (v, d, each) => ({
        ...v,
        single: d(v.single),
        married: d(v.married),
        perChild: each(v.perChild),
      })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => ({
        perChild: d(v.perChild),
        sharedPerParent: d(v.sharedPerParent),
      })),
    },
  };
}

// A year of arrival from abroad or of departure abroad in Fribourg (assujettissement durant une partie
// de la période fiscale): what its documents say, for the two runs of packages/rules-ch
// (core/part-year.ts).
//
// The law (LICD): the tax on the income of the period, its rate from an income converted to twelve
// months for what comes periodically (art. 63 al. 3), the deductions likewise (al. 4); the social
// deductions in proportion, in full for the rate (art. 36 al. 5); wealth at the end of the year or of
// the liability, its tax for that part only (art. 67). The guide says which figures to give, those
// from the day of arrival or to the day of departure (p. 4), and that the communal and church taxes
// follow the cantonal one in time (p. 46). Neither lists what is periodic, nor names benefits
// replacing a salary, nor how days are counted.
//
// The child deduction and the one for a modest income depend on the income: for the period they are
// the full year's in proportion (yearShare in ./compute.ts), as art. 36 al. 5 says.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { FribourgCantonal } from './canton.js';
import type { FrYearParams } from './params.js';

const LAW = 'fr-2025-law-licd-consolidee';
const GUIDE = 'fr-2025-guide-instructions-generales';

export const FR_PART_YEAR: PartYearLaw<FribourgCantonal> = {
  name: {
    en: 'The canton of Fribourg',
    fr: 'Le canton de Fribourg',
    de: 'Der Kanton Freiburg',
    it: 'Il Canton Friburgo',
  },
  rateTerm: 'revenu déterminant le taux',
  sources: {
    income: `${LAW} art. 63 al. 3 and 4 (p. 38)`,
    social: `${LAW} art. 36 al. 5 (p. 27)`,
    limits: `${LAW} art. 63 al. 4 (p. 38); ${GUIDE} p. 13 (code 2.130)`,
    wealth: `${LAW} art. 67 al. 1 and 2 (p. 40); ${GUIDE} p. 46 (B)`,
    arrival: `${GUIDE} p. 4`,
    departure: `${GUIDE} p. 4`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  costsByWork: `${GUIDE} p. 12 and 13 (codes 2.110 and 2.130)`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
    ...(c.healthSubsidy ? { healthSubsidy: year(c.healthSubsidy) } : {}),
    ...(c.lifeInsurancePremiums ? { lifeInsurancePremiums: year(c.lifeInsurancePremiums) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function frPeriodParams(P: FrYearParams, py: PartYear): FrYearParams {
  const A = P.amounts;
  const { limits } = FR_PART_YEAR.sources;
  /** A yearly number of days or kilometres, in proportion. */
  const count = (n: number) => Math.round((n * py.days) / 360);
  return {
    ...P,
    amounts: {
      ...A,
      travelMax: forPeriod(A.travelMax, py, limits, (v, d) => d(v)),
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
      health: forPeriod(A.health, py, limits, (v, _, each) => ({
        adult: each(v.adult),
        young: each(v.young),
        child: each(v.child),
      })),
      lifeInsurance: forPeriod(A.lifeInsurance, py, limits, (v, d) => ({
        married: d(v.married),
        other: d(v.other),
      })),
      savingsInterest: forPeriod(A.savingsInterest, py, limits, (v, d) => ({
        married: d(v.married),
        other: d(v.other),
      })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
    },
  };
}

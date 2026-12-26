// A year of arrival from abroad or of departure abroad in Jura (conditions de l'assujettissement
// réalisées durant une partie de l'année fiscale): what its documents say, for the two runs of
// packages/rules-ch (core/part-year.ts).
//
// The law (LI art. 55 al. 3 and 4) and its ordinance (ju-na-ordonnance-calcul-dans-le-temps art. 2):
// the tax on the income actually received in the period, its rate from an income converted to twelve
// months for what comes periodically; the deductions of LI art. 24 (professional costs), 31 let. d
// (insurance), 32 al. 2 (both spouses work) and 34 (the personal ones) in proportion to the time.
// The guide shows it on an arrival on 1 May (p. 18), whose months are twelfths of the year. Wealth
// is that of 31 December or of the end of the liability (LI art. 58 al. 1); its tax for the period
// only, as the guide's "prorata temporis" says of the whole assessment (p. 18). Neither lists what
// is periodic, nor names benefits replacing a salary.
//
// The deduction for pensioners depends on the income: for the period it is the full year's in
// proportion (yearShare in ./compute.ts).
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { JuraCantonal } from './canton.js';
import type { JuYearParams } from './params.js';

const LAW = 'ju-2026-law-li';
const ORDINANCE = 'ju-na-ordonnance-calcul-dans-le-temps';
const GUIDE = 'ju-2025-guide-general';

export const JU_PART_YEAR: PartYearLaw<JuraCantonal> = {
  name: {
    en: 'The canton of Jura',
    fr: 'Le canton du Jura',
    de: 'Der Kanton Jura',
    it: 'Il Canton Giura',
  },
  rateTerm: 'revenu déterminant le taux',
  sources: {
    income: `${LAW} art. 55 al. 3 (p. 36); ${ORDINANCE} art. 2 al. 3 (p. 1); ${GUIDE} p. 18`,
    social: `${LAW} art. 34 al. 4 (p. 24), art. 55 al. 4 (p. 36); ${ORDINANCE} art. 2 al. 2 (p. 1)`,
    limits: `${ORDINANCE} art. 2 al. 2 (p. 1); ${GUIDE} p. 18`,
    wealth: `${LAW} art. 58 al. 1 (p. 37); ${GUIDE} p. 18`,
    arrival: `${GUIDE} p. 18`,
    departure: `${GUIDE} p. 18`,
  },
  limitsSpelledOut: true,
  daysSpelledOut: false,
  costsByWork: `${GUIDE} p. 54`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/**
 * The constants of the period: the yearly amounts of LI art. 24, 31 let. d, 32 al. 2 and 34 cut to
 * the days, the rest as for a year. The maximums of childcare, training and gifts to parties are not
 * in the ordinance's list.
 */
export function juPeriodParams(P: JuYearParams, py: PartYear): JuYearParams {
  const A = P.amounts;
  const { limits, social } = JU_PART_YEAR.sources;
  /** A yearly number of days or kilometres, in proportion. */
  const count = (n: number) => Math.round((n * py.days) / 360);
  return {
    ...P,
    amounts: {
      ...A,
      professionalFlat: forPeriod(A.professionalFlat, py, limits, (v, d) => ({
        ...v,
        max: d(v.max),
      })),
      bikePerYear: forPeriod(A.bikePerYear, py, limits, (v, d) => d(v)),
      carPerKm: forPeriod(A.carPerKm, py, limits, (v) =>
        v.map(([km, ct]) => [Number.isFinite(km) ? count(km) : km, ct] as const),
      ),
      yearDays: forPeriod(A.yearDays, py, limits, count),
      meals: forPeriod(A.meals, py, limits, (v, d) => ({
        ...v,
        perYear: d(v.perYear),
        halfPerYear: d(v.halfPerYear),
      })),
      generalCosts: forPeriod(A.generalCosts, py, limits, (v, d) => d(v)),
      sideJobFlat: forPeriod(A.sideJobFlat, py, limits, (v, d) => ({
        ...v,
        min: d(v.min),
        max: d(v.max),
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      insurance: forPeriod(A.insurance, py, limits, (v, _, each) => ({
        married: each(v.married),
        other: each(v.other),
        child: each(v.child),
        young: each(v.young),
        notContributing: each(v.notContributing),
      })),
      visitingRights: forPeriod(A.visitingRights, py, social, (v, d) => d(v)),
      workingParent: forPeriod(A.workingParent, py, social, (v, d) => d(v)),
      children: forPeriod(A.children, py, social, (v, _, each) => ({
        each: each(v.each),
        eachFromThree: each(v.eachFromThree),
      })),
      married: forPeriod(A.married, py, social, (v, d) => d(v)),
    },
  };
}

// A year of arrival from abroad or of departure abroad in Valais (assujettissement inférieur à une
// année): what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (LF art. 61 al. 4, p. 42): the income of the period is taxed at the rate of an income worked
// out over twelve months for what comes regularly, by the length of the liability; what doesn't is
// added as it is. The guide (vs-2025-guide-declaration p. 10) names what is regular: earnings from a
// job or a business, what replaces them, pensions of every kind, the income of property; and what
// isn't: loyalty premiums and bonuses, dividends, the yearly interest of bonds and savings. Its
// example, arrival on 1 March: a salary of 26'600 counts for 31'920 (x 12 / 10), 27'900 in all for
// 33'220. The social deductions are given in proportion and in full for the rate (art. 31 al. 3).
// Wealth is what it is at the end, and only the tax for that time is due (art. 66 al. 1 and 4).
//
// What the documents don't spell out, and the result says: the yearly flat amounts and maximums in
// proportion (as in the cantons before it), the two deductions of art. 32 al. 3 that depend on the
// income (the year's in proportion, yearShare), the least and the most of the tax cut and the CHF 300
// per child in proportion, and the wealth deduction: art. 59 al. 3 gives it in proportion "en cas
// d'assujettissement partiel"; taken in full before a tax that is due for the days only, it is. The
// personal tax is due for the time (art. 177). The limit on the wealth tax: no tax where it could
// apply, as for a full year.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { ValaisCantonal } from './canton.js';
import type { VsYearParams } from './params.js';

const LAW = 'vs-2026-law-loi-fiscale';
const GUIDE = 'vs-2025-guide-declaration';

export const VS_PART_YEAR: PartYearLaw<ValaisCantonal> = {
  name: {
    en: 'The canton of Valais',
    fr: 'Le canton du Valais',
    de: 'Der Kanton Wallis',
    it: 'Il Canton Vallese',
  },
  rateTerm: 'revenu déterminant le taux',
  sources: {
    income: `${LAW} art. 61 al. 3 and 4 (p. 42); ${GUIDE} p. 10`,
    social: `${LAW} art. 31 al. 3 (p. 28)`,
    limits: `${LAW} art. 61 al. 4 (p. 42); ${GUIDE} p. 10`,
    wealth: `${LAW} art. 66 al. 1 and 4 (p. 44 and 45), art. 59 al. 2 and 3 (p. 40)`,
    arrival: `${GUIDE} p. 6 (Déplacement de domicile) and 10`,
    departure: `${GUIDE} p. 6 (Déplacement de domicile)`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  benefits: `${GUIDE} p. 10`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function vsPeriodParams(P: VsYearParams, py: PartYear): VsYearParams {
  const A = P.amounts;
  const { limits, social } = VS_PART_YEAR.sources;
  /** A yearly number of days or kilometres, in proportion. */
  const count = (n: number) => Math.round((n * py.days) / 360);
  return {
    ...P,
    amounts: {
      ...A,
      commute: forPeriod(A.commute, py, limits, (v, d) => ({
        ...v,
        bikePerYear: d(v.bikePerYear),
      })),
      carPerKm: forPeriod(A.carPerKm, py, limits, (v) =>
        v.map(([km, rate]) => [count(km), rate] as const),
      ),
      drivingDays: forPeriod(A.drivingDays, py, limits, count),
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
      insurance: forPeriod(A.insurance, py, limits, (v, d, each) => ({
        married: d(v.married),
        other: d(v.other),
        perChild: each(v.perChild),
      })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
      ownChildcare: forPeriod(A.ownChildcare, py, limits, (v, d) => d(v)),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      child: forPeriod(A.child, py, social, (v, _, each) => ({
        under6: each(v.under6),
        from6: each(v.from6),
        from16: each(v.from16),
        fromThird: each(v.fromThird),
      })),
      workingPensioner: forPeriod(A.workingPensioner, py, social, (v, d) => d(v)),
      taxCut: forPeriod(A.taxCut, py, social, (v, d) => ({ ...v, min: d(v.min), max: d(v.max) })),
      childRebate: forPeriod(A.childRebate, py, social, (v, _, each) => each(v)),
      personalTax: forPeriod(A.personalTax, py, `${LAW} art. 177 (p. 102)`, (v, d) => d(v)),
    },
  };
}

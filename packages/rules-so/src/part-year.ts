// A year of arrival from abroad or of departure abroad in Solothurn: what its documents say, for the
// two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG § 74 Abs. 3 and 4): the tax on the income of the period, at the rate of an income
// converted to twelve months where it comes regularly, the same for the deductions; income comes
// regularly when it recurs, as a rule by the month, the quarter or the half-year (VVStG § 40 Abs. 2),
// daily allowances included. The social deductions in proportion, in full for the rate (§ 43 Abs. 2);
// off the wealth in proportion too (§ 71 Abs. 4), its value at the end of the year or of the
// liability and its tax for the period (§ 77 Abs. 1 and 3). A month has 30 days and a year 360
// (VVStG § 38 Abs. 1). The personal tax is due in full (VVStG § 37 Abs. 2).
//
// The yearly maximums of the other deductions: the law only says that its rule on income holds for
// the deductions in the same way (§ 74 Abs. 4), so the result says they aren't spelled out. The flat
// amounts for the costs of work follow the time worked (StVO 13 § 2 Abs. 3).
//
// The deduction of a pensioner with a low income (§ 43 Abs. 1 Bst. f) depends on the income: for the
// period it is the full year's in proportion to the days (yearShare in ./compute.ts). The deductions
// off the wealth are cut to the days too: § 71 Abs. 4 asks it for a "teilweise Steuerpflicht", and
// § 77 Abs. 3 for the tax. Both together would cut them twice; § 71 Abs. 4 stands beside § 43 Abs. 3,
// the partial liability in space (§ 12), where § 43 Abs. 2 has its own rule for part of a year. So
// the deductions off the wealth stay whole and the tax alone is cut to the days.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { SolothurnCantonal } from './canton.js';
import type { SoYearParams } from './params.js';

const LAW = 'so-2026-law-steuergesetz';
const VV = 'so-2026-law-vollzugsverordnung';
const NR13 = 'so-2026-law-steuerverordnung-13-berufskosten';

export const SO_PART_YEAR: PartYearLaw<SolothurnCantonal> = {
  name: {
    en: 'The canton of Solothurn',
    fr: 'Le canton de Soleure',
    de: 'Der Kanton Solothurn',
    it: 'Il Canton Soletta',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 74 Abs. 3 and 4 (p. 34 and 35); ${VV} § 40 Abs. 2 (p. 9)`,
    social: `${LAW} § 43 Abs. 2 (p. 24)`,
    limits: `${LAW} § 74 Abs. 4 (p. 35); ${VV} § 38 Abs. 1 (p. 9)`,
    wealth: `${LAW} § 77 Abs. 1 and 3 (p. 35); ${VV} § 38 Abs. 1 (p. 9)`,
    arrival: `${LAW} § 13 Abs. 1 (p. 5), § 74 Abs. 3 (p. 34)`,
    departure: `${LAW} § 13 Abs. 2 (p. 5), § 74 Abs. 3 (p. 34)`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: true,
  benefits: `${VV} § 40 Abs. 2 (p. 9)`,
  costsByWork: `${NR13} § 2 Abs. 3 (p. 1)`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function soPeriodParams(P: SoYearParams, py: PartYear): SoYearParams {
  const A = P.amounts;
  const { limits, social } = SO_PART_YEAR.sources;
  return {
    ...P,
    amounts: {
      ...A,
      commuteMax: forPeriod(A.commuteMax, py, limits, (v, d) => d(v)),
      commuteBike: forPeriod(A.commuteBike, py, limits, (v, d) => d(v)),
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
        raiseBp: v.raiseBp,
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
      child: forPeriod(A.child, py, social, (v, _, each) => each(v)),
    },
  };
}

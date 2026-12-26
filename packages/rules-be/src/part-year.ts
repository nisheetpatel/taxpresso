// A year of arrival from abroad or of departure abroad in Bern (unterjährige Steuerpflicht): what its
// documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, the social deductions in proportion (Art. 71
// Abs. 1); for the rate, income and costs that come regularly converted to a year, the social
// deductions in full (Abs. 2); wealth at the end of the year or of the liability (Art. 72 Abs. 1),
// its tax in proportion (Art. 73 Abs. 1 lit. a). The 2025 law says the same, on the same pages.
//
// The modest income deduction (Art. 40 Abs. 6 and 7) depends on the income: for the period it is the
// full year's in proportion to the days (yearShare in ./compute.ts). The flat professional costs are
// to be reduced "appropriately" for part of a year (Berufskostenverordnung Art. 6 Abs. 3); the other
// yearly amounts are reduced to the days as the social deductions, which no document says one by
// one, so the result says it. The guide (be-2025-wegleitung-np-de p. 15) names the return for part
// of a year and nothing more; neither it nor the law says how days are counted, nor whether
// benefits replacing a salary come "regularly".
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { BernCantonal } from './canton.js';
import type { BeYearParams } from './params.js';

const LAW = 'be-2026-stg-de';
const GUIDE = 'be-2025-wegleitung-np-de';

export const BE_PART_YEAR: PartYearLaw<BernCantonal> = {
  name: {
    en: 'The canton of Bern',
    fr: 'Le canton de Berne',
    de: 'Der Kanton Bern',
    it: 'Il Canton Berna',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} Art. 71 Abs. 1 and 2 (p. 43)`,
    social: `${LAW} Art. 71 Abs. 1 and 2 (p. 43)`,
    limits: `${LAW} Art. 71 Abs. 1 and 2 (p. 43); be-na-deductions-berufskostenverordnung Art. 6 Abs. 3 (p. 2)`,
    wealth: `${LAW} Art. 72 Abs. 1 and 73 Abs. 1 lit. a (p. 44)`,
    arrival: `${GUIDE} p. 15 (Seite 6)`,
    departure: `${GUIDE} p. 10, 15 and 133 (Seiten 1, 6 and 124)`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
    ...(c.childEducation ? { childEducation: c.childEducation.map((a) => a && year(a)) } : {}),
  }),
};

/** The rate in percent, to four decimals, as the official tables print it (Einheitssatz). */
export const BE_RATE = {
  decimals: 4,
  source: (taxYear: number) => `be-${taxYear}-tariff-einkommen-alleinstehende p. 1 (Einheitssatz)`,
} as const;

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function bePeriodParams(P: BeYearParams, py: PartYear): BeYearParams {
  const A = P.amounts;
  const { limits, social } = BE_PART_YEAR.sources;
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
        marriedNone: d(v.marriedNone),
        otherNone: d(v.otherNone),
        perChild: each(v.perChild),
      })),
      childcareMax: forPeriod(A.childcareMax, py, limits, (v, d) => d(v)),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => ({ ...v, max: d(v.max) })),
      general: forPeriod(A.general, py, social, (v, d) => d(v)),
      single: forPeriod(A.single, py, social, (v, d, each) => ({
        base: d(v.base),
        perChild: each(v.perChild),
      })),
      child: forPeriod(A.child, py, social, (v, _, each) => each(v)),
      education: forPeriod(A.education, py, social, (v, d) => d(v)),
    },
  };
}

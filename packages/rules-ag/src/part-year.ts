// A year of arrival from abroad or of departure abroad in Aargau (unterjährige Steuerpflicht): what
// its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, at the rate of an income converted to twelve
// months where it comes regularly (§ 58 Abs. 3), the same for the deductions (Abs. 4); the social
// deductions in proportion, in full for the rate (§ 42 Abs. 3); wealth at the end of the year or of
// the liability, its tax for the period (§ 60 Abs. 1 and 3). The guide says the same (p. 5) and
// points to a leaflet, "Zeitliche Bemessung bei unterjähriger Steuerpflicht und in besonderen
// Fällen", which docs/sources/ag doesn't hold: which yearly limits are reduced and how days are
// counted come from the law's general rule, so the result says it. The limit on childcare is
// reduced to the time of work (Merkblatt Kinderbetreuungskosten 4.6), here the days of the period.
//
// The low-income deduction (§ 42 Abs. 1bis) depends on the income: for the period it is the full
// year's in proportion to the days (yearShare in ./compute.ts).
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { AargauCantonal } from './canton.js';
import type { AgYearParams } from './params.js';

const LAW = 'ag-na-law-steuergesetz';
const GUIDE = 'ag-2025-guide-wegleitung';

export const AG_PART_YEAR: PartYearLaw<AargauCantonal> = {
  name: {
    en: 'The canton of Aargau',
    fr: 'Le canton d’Argovie',
    de: 'Der Kanton Aargau',
    it: 'Il Canton Argovia',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 58 Abs. 3 and 4 (p. 34); ${GUIDE} p. 5`,
    social: `${LAW} § 42 Abs. 3 (p. 28)`,
    limits: `${LAW} § 58 Abs. 4 (p. 34); ag-2026-deductions-kinderbetreuungskosten p. 7 (4.6)`,
    wealth: `${LAW} § 60 Abs. 1 and 3 (p. 35)`,
    arrival: `${GUIDE} p. 5`,
    departure: `${GUIDE} p. 5`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The tables' rate in percent: four decimals, rounded down, and the tax rounded down to the franc. */
export const AG_RATE = {
  decimals: 4,
  source: 'ag-2025-tariff-einkommenssteuer p. 2 (5. Rundung, 7. Beispiel)',
} as const;

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function agPeriodParams(P: AgYearParams, py: PartYear): AgYearParams {
  const A = P.amounts;
  const { limits, social } = AG_PART_YEAR.sources;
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
      insurance: forPeriod(A.insurance, py, limits, (v, d) => ({
        married: d(v.married),
        other: d(v.other),
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => ({
        perChild: d(v.perChild),
        perParentShared: d(v.perParentShared),
      })),
      child: forPeriod(A.child, py, social, (v, _, each) => ({
        under14: each(v.under14),
        under18: each(v.under18),
        adult: each(v.adult),
      })),
    },
  };
}

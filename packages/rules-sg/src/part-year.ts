// A year of arrival from abroad or of departure abroad in St. Gallen (unterjährige Steuerpflicht):
// what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, at the rate of an income converted to twelve
// months where it comes regularly (Art. 66 Abs. 3), the same for the deductions (Abs. 4); the social
// deductions in proportion, in full for the rate (Art. 48 Abs. 3); wealth at the end of the year or
// of the liability, its tax for the period (Art. 68).
//
// The Steuerbuch (StB 66 Nr. 2) says what is regular (p. 2: salary with a contractual 13th month,
// benefits replacing a salary, pensions, alimony, travel and meals, every kind of debt interest, at
// most a year's) and what isn't (a bonus, the income of securities, training, buy-ins, pillar 3a,
// illness costs, donations), and reduces flat amounts, minimums and maximums by the days of tax
// liability, not of work (p. 1). Its worked examples (p. 3 to 5) are tests. Merkblatt 8 (p. 3) names
// the reduced lines: Form 4 3.1 and 5.1, 14, 16.1 (a flat amount this engine doesn't use), 16.2, 17
// and 23, and not the maximums of pillar 3a, party payments (16.3) and training (16.4), which stay
// whole. The maximum of the travel costs (Form 4, 1) isn't on that list: it is reduced here by the
// Steuerbuch's rule for maximums. Days are 30 to a month over 360, for the tax on wealth too.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { StGallenCantonal } from './canton.js';
import type { SgYearParams } from './params.js';

const LAW = 'sg-2026-law-steuergesetz';
const STB = 'sg-na-tariff-bemessung-unterjaehrig-stb-66-2';
const LEAFLET = 'sg-2026-guide-merkblatt-unterjaehrig';

export const SG_PART_YEAR: PartYearLaw<StGallenCantonal> = {
  name: {
    en: 'The canton of St. Gallen',
    fr: 'Le canton de Saint-Gall',
    de: 'Der Kanton St. Gallen',
    it: 'Il Canton San Gallo',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} Art. 66 Abs. 3 and 4 (p. 30); ${STB} p. 1 and 2`,
    social: `${LAW} Art. 48 Abs. 3 (p. 26); ${LEAFLET} p. 3 (7.)`,
    limits: `${STB} p. 1; ${LEAFLET} p. 3 (7.)`,
    wealth: `${LAW} Art. 68 Abs. 1 and 3 (p. 30 and 31); ${LEAFLET} p. 4 (10.)`,
    arrival: `${STB} p. 1, 3 and 4; sg-2025-guide-wegleitung p. 11`,
    departure: `${LEAFLET} p. 2 and 3; sg-2025-guide-wegleitung p. 11`,
  },
  limitsSpelledOut: true,
  daysSpelledOut: true,
  benefits: `${STB} p. 2 (Erwerbsersatzeinkünfte)`,
  debtInterest: `${STB} p. 2 (alle Arten von Schuldzinsen)`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
    ...(c.children
      ? {
          children: c.children.map((ch) => ({
            ...ch,
            ...(ch.educationCosts ? { educationCosts: year(ch.educationCosts) } : {}),
            ...(ch.scholarships ? { scholarships: year(ch.scholarships) } : {}),
          })),
        }
      : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function sgPeriodParams(P: SgYearParams, py: PartYear): SgYearParams {
  const A = P.amounts;
  const { limits, social } = SG_PART_YEAR.sources;
  return {
    ...P,
    amounts: {
      ...A,
      travel: forPeriod(A.travel, py, limits, (v, d) => ({
        ...v,
        max: d(v.max),
        bikePerYear: d(v.bikePerYear),
      })),
      meals: forPeriod(A.meals, py, limits, (v, d) => ({
        ...v,
        perYear: d(v.perYear),
        halfPerYear: d(v.halfPerYear),
      })),
      otherFlat: forPeriod(A.otherFlat, py, limits, (v, d) => ({
        ...v,
        base: d(v.base),
        max: d(v.max),
      })),
      sideJob: forPeriod(A.sideJob, py, limits, (v, d) => ({
        ...v,
        min: d(v.min),
        max: d(v.max),
      })),
      insurance: forPeriod(A.insurance, py, limits, (v, d, each) => ({
        married: d(v.married),
        other: d(v.other),
        marriedExtra: d(v.marriedExtra),
        otherExtra: d(v.otherExtra),
        perChild: each(v.perChild),
      })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      child: forPeriod(A.child, py, social, (v, d, each) => ({
        preschool: each(v.preschool),
        school: each(v.school),
        educationMax: d(v.educationMax),
        educationExcess: d(v.educationExcess),
      })),
    },
  };
}

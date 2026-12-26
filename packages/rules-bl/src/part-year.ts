// A year of arrival from abroad or of departure abroad in Basel-Landschaft (unterjährige Steuerpflicht):
// what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, at the rate of an income converted to twelve
// months where it comes regularly (§ 87 Abs. 3), the deductions likewise (Abs. 4); the social
// deductions in proportion, in full for the rate (§ 90 Abs. 2); wealth at the end of the year or of
// the liability, its tax for that part of the year (§ 91 Abs. 1 and 3).
//
// The canton's manual (Steuerbuch, 87 Nr. 1, p. 273 to 286) says what is regular (salary with the 13th
// month, benefits replacing it, alimony, pensions) and what isn't (a bonus, the income of securities),
// and ends with a table of every deduction (p. 286): the flat amounts and yearly maximums in
// proportion, the canton's flat CHF 500 for work costs whole and never converted, training, pillar
// 3a, buy-ins, illness costs and donations as paid. Its example of an arrival on 1 May is a test.
// The child reduction comes off the tax, in proportion too. The deduction for pensioners depends on
// the income: for the period it is the full year's in proportion (yearShare in ./compute.ts).
//
// The manual counts days in two ways: actual days, 365 a year (p. 284), and 30 to a month, 360 a
// year, in every example (p. 274, 275, 284 and 285). The examples are followed, and it is said.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { BaselLandCantonal } from './canton.js';
import type { BlYearParams } from './params.js';

const LAW = 'bl-na-steuergesetz-331';
const BOOK = 'bl-na-steuerbuch';
const GUIDE = 'bl-2026-wegleitung';

export const BL_PART_YEAR: PartYearLaw<BaselLandCantonal> = {
  name: {
    en: 'The canton of Basel-Landschaft',
    fr: 'Le canton de Bâle-Campagne',
    de: 'Der Kanton Basel-Landschaft',
    it: 'Il Canton Basilea Campagna',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 87 Abs. 3 and 4 (p. 56); ${BOOK} p. 273 to 275 (87 Nr. 1, Ziffer 2.2)`,
    social: `${LAW} § 90 Abs. 2 (p. 56); ${BOOK} p. 286 (Anhang IV)`,
    limits: `${LAW} § 87 Abs. 4 (p. 56); ${BOOK} p. 274 (Ziffer 2.2.3) and 286 (Anhang IV)`,
    wealth: `${LAW} § 91 Abs. 1 and 3 (p. 56 and 57); ${BOOK} p. 277 and 278 (Ziffer 3)`,
    arrival: `${GUIDE} p. 4 (Zuzug aus dem Ausland)`,
    departure: `${GUIDE} p. 5 (Wegzug ins Ausland)`,
  },
  limitsSpelledOut: true,
  daysSpelledOut: {
    en: 'Your canton’s manual says it counts actual days, but its own examples count 30 to a month and 360 to a year, as the federal tax does. Taxpresso follows the examples; counting actual days would change the tax slightly.',
    fr: 'Le manuel de votre canton dit compter les jours effectifs, mais ses propres exemples comptent 30 jours par mois et 360 par an, comme l’impôt fédéral. Taxpresso suit les exemples ; compter les jours effectifs changerait un peu l’impôt.',
    de: 'Das Steuerbuch deines Kantons sagt, es zähle effektive Tage, seine eigenen Beispiele rechnen aber mit 30 Tagen pro Monat und 360 pro Jahr, wie die Bundessteuer. Taxpresso folgt den Beispielen; mit effektiven Tagen wäre die Steuer leicht anders.',
    it: 'Il manuale del tuo Cantone dice di contare i giorni effettivi, ma i suoi stessi esempi contano 30 giorni al mese e 360 all’anno, come l’imposta federale. Taxpresso segue gli esempi; contare i giorni effettivi cambierebbe di poco l’imposta.',
  },
  benefits: `${BOOK} p. 273 (Erwerbsersatzeinkünfte)`,
  costsByWork: `${BOOK} p. 275 and 285`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function blPeriodParams(P: BlYearParams, py: PartYear): BlYearParams {
  const A = P.amounts;
  const { limits, social } = BL_PART_YEAR.sources;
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
      sideJob: forPeriod(A.sideJob, py, limits, (v, d) => ({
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
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      childReduction: forPeriod(A.childReduction, py, social, (v, _, each) => each(v)),
    },
  };
}

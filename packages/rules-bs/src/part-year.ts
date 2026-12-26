// A year of arrival from abroad or of departure abroad in Basel-Stadt (unterjährige Steuerpflicht):
// what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, its rate from a year's income, what comes
// regularly being converted and one-off income not (§ 40 Abs. 3), the deductions likewise (Abs. 4);
// the social deductions in proportion, in full for the rate (§ 35 Abs. 3 and 4); wealth at the end
// of the year or of the liability (§ 49 Abs. 2, § 53) and its tax for that time only. The guide says
// the same (p. 8). Neither lists what comes regularly, nor names benefits replacing a salary, nor
// says how days are counted.
//
// The yield value of accounts and securities rests on a whole year's income, the previous year's
// when the liability ends before 31 December (StV § 49 Abs. 2 and 4): not asked, so the engine
// computes no tax where it decides (NOTE.partYearYield, ./compute.ts).
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { BaselCantonal } from './canton.js';
import type { BsYearParams } from './params.js';

const LAW = 'bs-na-law-stg';
const GUIDE = 'bs-2026-guide-wegleitung-b';

export const BS_PART_YEAR: PartYearLaw<BaselCantonal> = {
  name: {
    en: 'The canton of Basel-Stadt',
    fr: 'Le canton de Bâle-Ville',
    de: 'Der Kanton Basel-Stadt',
    it: 'Il Canton Basilea Città',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 40 Abs. 3 and 4 (p. 19); ${GUIDE} p. 8`,
    social: `${LAW} § 35 Abs. 3 and 4 (p. 16)`,
    limits: `${LAW} § 40 Abs. 4 (p. 19) and § 27 Abs. 2 (p. 12); ${GUIDE} p. 31`,
    wealth: `${LAW} § 49 Abs. 2 (p. 20) and § 53 Abs. 3 (p. 21); ${GUIDE} p. 8`,
    arrival: `${GUIDE} p. 8`,
    departure: `${GUIDE} p. 8`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  costsByWork: `${GUIDE} p. 31`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function bsPeriodParams(P: BsYearParams, py: PartYear): BsYearParams {
  const A = P.amounts;
  const { limits, social } = BS_PART_YEAR.sources;
  return {
    ...P,
    amounts: {
      ...A,
      professionalFlat: forPeriod(A.professionalFlat, py, limits, (v, d) => ({
        ...v,
        amount: d(v.amount),
        minimum: d(v.minimum),
      })),
      commuteMax: forPeriod(A.commuteMax, py, limits, (v, d) => d(v)),
      commuteRates: forPeriod(A.commuteRates, py, limits, (v, d) => ({
        ...v,
        bikePerYear: d(v.bikePerYear),
      })),
      meals: forPeriod(A.meals, py, limits, (v, d) => ({
        ...v,
        perYear: d(v.perYear),
        reducedPerYear: d(v.reducedPerYear),
        maxDays: Math.round((v.maxDays * py.days) / 360),
      })),
      insurance: forPeriod(A.insurance, py, limits, (v, d) => ({
        married: d(v.married),
        single: d(v.single),
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
      social: forPeriod(A.social, py, social, (v, d, each) => ({
        child: each(v.child),
        married: d(v.married),
        singleParent: d(v.singleParent),
        single: d(v.single),
        retiree: d(v.retiree),
      })),
    },
  };
}

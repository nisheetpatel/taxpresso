// A year of arrival from abroad or of departure abroad in Thurgau (unterjährige Steuerpflicht):
// what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG § 55 Abs. 3): the tax on the income of the period, at the rate of an income converted
// to twelve months where it comes regularly, the deductions likewise (StV § 15 Abs. 2); the social
// deductions in proportion, in full for the rate (StG § 36 Abs. 4); wealth at the end of the year or
// of the liability, its tax for the period (§ 55 Abs. 4).
//
// The tax office's practice (StP 55 Nr. 3) says what is regular (salary with a 13th month that is
// owed, pensions, alimony, the flat amounts, travel and meals, mortgage interest) and what isn't (a
// bonus, the income of securities, other debt interest, training, buy-ins, pillar 3a, childcare,
// illness costs, donations). Its worked examples (StP 55 Nr. 4 and 5) are tests: they cut the
// maximums of the meals and of the insurance premiums to the months, and leave the tax-free wealth
// whole. Days are 30 to a month over 360 (StP 188a Nr. 2: 180/360 for an arrival on 1 July).
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { ThurgauCantonal } from './canton.js';
import type { TgYearParams } from './params.js';

const LAW = 'tg-na-law-steuergesetz';
const ORD = 'tg-na-law-steuerverordnung';
const RATE = 'tg-na-stp-55-3-satzbestimmung';

export const TG_PART_YEAR: PartYearLaw<ThurgauCantonal> = {
  name: {
    en: 'The canton of Thurgau',
    fr: 'Le canton de Thurgovie',
    de: 'Der Kanton Thurgau',
    it: 'Il Canton Turgovia',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 55 Abs. 3 (p. 26); ${ORD} § 15 Abs. 2 (p. 8); ${RATE} (2.)`,
    social: `${LAW} § 36 Abs. 4 (p. 21); tg-na-stp-36-4-ahv-alter (1.)`,
    limits: `${ORD} § 15 Abs. 2 (p. 8); tg-na-stp-55-4-zuzug-beispiel; tg-na-stp-55-5-wegzug-beispiel`,
    wealth: `${LAW} § 55 Abs. 4 (p. 26); ${RATE} (3.)`,
    arrival: 'tg-na-stp-55-2-unterjaehrig (2.2); tg-na-stp-55-4-zuzug-beispiel',
    departure: 'tg-na-stp-55-2-unterjaehrig (2.2); tg-na-stp-55-5-wegzug-beispiel',
  },
  limitsSpelledOut: true,
  daysSpelledOut: true,
  benefits: `${RATE} (2.2: Sozial- und andere Versicherungen)`,
  asPaid: `${RATE} (2.5: unregelmässig abfliessende Aufwände)`,
};

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function tgPeriodParams(P: TgYearParams, py: PartYear): TgYearParams {
  const A = P.amounts;
  const { limits, social } = TG_PART_YEAR.sources;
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
        min: d(v.min),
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
        perChild: each(v.perChild),
      })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => ({ ...v, max: d(v.max) })),
      child: forPeriod(A.child, py, social, (v, _d, each) => ({
        base: each(v.base),
        training: each(v.training),
        trainingFrom20: each(v.trainingFrom20),
      })),
      childCredit: forPeriod(
        A.childCredit,
        py,
        `${ORD} § 46b Abs. 2 (p. 19); tg-na-stp-188a-2-steuergutschrift (5.2)`,
        (v, _d, each) => each(v),
      ),
    },
  };
}

// A year of arrival from abroad or of departure abroad in Lucerne (unterjährige Steuerpflicht): what
// its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, at the rate of an income converted to twelve
// months where it comes regularly (§ 54 Abs. 4), the same for the deductions (Abs. 5); the social
// deductions in proportion, in full for the rate (§ 42 Abs. 4); wealth at the end of the year or of
// the liability, its tax for the days (§ 55 Abs. 1 and 3).
//
// The Steuerbuch (volume 1, § 53 to 56 Nr. 2, p. 217 to 219) says what is regular (salary with the
// 13th month, benefits replacing a salary, alimony, pensions) and what isn't (a bonus, the income of
// securities), and lists each deduction: in proportion the flat work costs, the insurance maximum,
// the two-earner deduction and the social deductions; as paid pillar 3a, buy-ins and training. Its
// worked example of an arrival on 1 May is a test. The conversion goes by the days of tax liability.
// The flat work costs go by the time worked, in whole months rounded up (p. 106, 1.): counted here
// for all the months of the period, and said.
//
// The degressive deduction (§ 42 Abs. 1 lit. e and f) depends on the income: for the period it is the
// full year's in proportion (yearShare in ./compute.ts). The Personalsteuer is due by whoever is
// taxable in the canton at the end of the year (§ 230 Abs. 1): whole after an arrival, none after a
// departure.
import { forDays, forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { LucerneCantonal } from './canton.js';
import type { LuYearParams } from './params.js';

const LAW = 'lu-2026-law-steuergesetz';
const BOOK = 'lu-2026-deductions-steuerbuch-band1';
const LEAFLET = 'lu-2026-guide-merkblatt-unterjaehrig';

export const LU_PART_YEAR: PartYearLaw<LucerneCantonal> = {
  name: {
    en: 'The canton of Lucerne',
    fr: 'Le canton de Lucerne',
    de: 'Der Kanton Luzern',
    it: 'Il Canton Lucerna',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 54 Abs. 4 and 5 (p. 29); ${BOOK} p. 217 to 219 (§ 53 to 56 Nr. 2)`,
    social: `${LAW} § 42 Abs. 4 (p. 24); ${BOOK} p. 218`,
    limits: `${BOOK} p. 218 (Abzüge); ${LEAFLET} p. 2`,
    wealth: `${LAW} § 55 Abs. 1 and 3 (p. 29); ${BOOK} p. 223 (§ 53 to 56 Nr. 3)`,
    arrival: `${LEAFLET} p. 1 and 2; lu-2026-guide-wegleitung-unterjaehrig p. 9`,
    departure: `${LEAFLET} p. 1 and 2; lu-2026-guide-wegleitung-unterjaehrig p. 9`,
  },
  limitsSpelledOut: true,
  daysSpelledOut: true,
  benefits: `${BOOK} p. 217 (Erwerbsersatzeinkünfte)`,
  debtInterest: `${BOOK} p. 218 and 219 (Schuldzinsen, Hypothekarzins)`,
  costsByWork: `${BOOK} p. 106 and 219; ${LEAFLET} p. 2`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
};

/** The rate in percent, to five decimals, as the official table prints it (Prozent). */
export const LU_RATE = {
  decimals: 5,
  source: (taxYear: number) => `lu-${taxYear}-tariff-berechnungstabelle-einkommen p. 1 (Prozent)`,
} as const;

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function luPeriodParams(P: LuYearParams, py: PartYear): LuYearParams {
  const A = P.amounts;
  const { limits, social } = LU_PART_YEAR.sources;
  // The flat work costs: whole months, rounded up (Steuerbuch p. 106, 1.).
  const months = (v: number) => forDays(v, Math.ceil(py.days / 30) * 30);
  const flat = `${limits}; ${BOOK} p. 106 (1.)`;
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
      professionalFlat: forPeriod(A.professionalFlat, py, flat, (v) => ({
        ...v,
        min: months(v.min),
        max: months(v.max),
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
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      child: forPeriod(A.child, py, social, (v, _, each) => ({
        base: each(v.base),
        away: each(v.away),
      })),
      ownCare: forPeriod(A.ownCare, py, social, (v, d) => d(v)),
      childcareMax: forPeriod(A.childcareMax, py, social, (v, d) => d(v)),
      sharedCare: forPeriod(A.sharedCare, py, social, (v, d) => ({
        own: d(v.own),
        max: d(v.max),
        thirdPartyTotal: d(v.thirdPartyTotal),
      })),
    },
  };
}

// A year of arrival from abroad or of departure abroad in Ticino (assoggettamento inferiore al periodo
// fiscale): what its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (LT): the tax on the income of the period, its rate from the income converted to twelve
// months for what comes regularly (art. 50 cpv. 3), the deductions likewise (cpv. 4); the social
// deductions in proportion, in full for the rate (art. 34 cpv. 5); wealth at the end of the year or
// of the liability, its tax for that part only (art. 52 cpv. 1 and 4). The instructions (p. 10 and
// 11) and the note that comes with the return of someone who left say the same: salary, property
// income and pensions are converted, a bonus isn't. They don't name benefits replacing a salary.
//
// The professional costs are given in proportion when the job lasted part of the year (instructions
// p. 23). The flat amount for other costs is also halved for a job of under 6 months in the year
// (art. 25 cpv. 2), and no document says how the two combine nor whether months worked abroad count:
// for a period under 6 months the engine computes no tax where that amount decides (NOTE.halfYear).
//
// The exemption of AVS and AI pensioners (art. 34 cpv. 2) depends on the income: for the period it is
// the full year's in proportion (yearShare in ./compute.ts). The personal tax is owed whole by whoever
// is taxable at the end of the year or of the liability (art. 290 cpv. 1). The brake on the wealth tax
// (art. 49a) is not computed; a year or a period where it could apply gives no tax, as for a full
// year.
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { TicinoCantonal } from './canton.js';
import type { TiYearParams } from './params.js';

const LAW = 'ti-na-law-lt-640-100';
const GUIDE = 'ti-2025-guide-istruzioni-pf-pdf';
const NOTE = 'ti-2025-guide-assoggettamento-inferiore';

export const TI_PART_YEAR: PartYearLaw<TicinoCantonal> = {
  name: {
    en: 'The canton of Ticino',
    fr: 'Le canton du Tessin',
    de: 'Der Kanton Tessin',
    it: 'Il Cantone Ticino',
  },
  rateTerm: 'reddito determinante per l’aliquota',
  sources: {
    income: `${LAW} art. 50 cpv. 3 and 4; ${GUIDE} p. 10 and 11; ${NOTE} p. 1`,
    social: `${LAW} art. 34 cpv. 5; ${GUIDE} p. 30 (25.)`,
    limits: `${LAW} art. 50 cpv. 4; ${GUIDE} p. 23 (9.)`,
    wealth: `${LAW} art. 52 cpv. 1 and 4; ${GUIDE} p. 10 and 11; ${NOTE} p. 2 (§ 1.1)`,
    arrival: `${GUIDE} p. 10 (Inizio di assoggettamento in Ticino)`,
    departure: `${NOTE} p. 1 and 2 (§ 1.1); ${GUIDE} p. 11`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  costsByWork: `${GUIDE} p. 23 (9.)`,
  yearCantonal: (c, year) => {
    const out = { ...c };
    if (c.childcare) out.childcare = c.childcare.map((a) => a && year(a));
    // The year's rate is that of a full year of work.
    delete out.monthsWorked;
    delete out.partYear;
    return out;
  },
};

/** The rate in percent, to three decimals, as the law prints it (Aliquota effettiva). */
export const TI_RATE = {
  decimals: 3,
  source: `${LAW} art. 35 cpv. 1 and 2 (Aliquota effettiva)`,
} as const;

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function tiPeriodParams(P: TiYearParams, py: PartYear): TiYearParams {
  const A = P.amounts;
  const { limits, social } = TI_PART_YEAR.sources;
  return {
    ...P,
    amounts: {
      ...A,
      commute: forPeriod(A.commute, py, limits, (v, d) => ({ ...v, bikeMax: d(v.bikeMax) })),
      commuteMaxDays:
        A.commuteMaxDays &&
        forPeriod(A.commuteMaxDays, py, limits, (v) => Math.round((v * py.days) / 360)),
      meals: forPeriod(A.meals, py, limits, (v, d) => ({
        ...v,
        perYear: d(v.perYear),
        reducedPerYear: d(v.reducedPerYear),
      })),
      otherFlat: forPeriod(A.otherFlat, py, limits, (v, d) => ({ ...v, amount: d(v.amount) })),
      sideJobFlat: forPeriod(A.sideJobFlat, py, limits, (v, d) => d(v)),
      insurance: forPeriod(A.insurance, py, limits, (v, d, each) => ({
        married: d(v.married),
        other: d(v.other),
        marriedNoPension: d(v.marriedNoPension),
        otherNoPension: d(v.otherNoPension),
        perChild: each(v.perChild),
      })),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
      child: forPeriod(A.child, py, social, (v, _, each) => each(v)),
    },
  };
}

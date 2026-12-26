// A year of arrival from abroad or of departure abroad in Zurich (unterjährige Steuerpflicht): what
// its documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax is levied on the income of the period, its rate on the income converted to
// twelve months, what is not periodic not converted (§ 49 Abs. 3), and the deductions the same way
// (Abs. 4); the child deductions in proportion, in full for the rate (§ 34 Abs. 3); wealth at the
// end of the year or of the liability, its tax for the period (§ 51 Abs. 1 and 3). The 2025 law says
// the same (zh-2025-law-steuergesetz-631-1-stand-2025 p. 20, 25 and 26).
//
// Which yearly amounts are reduced, and how: the guide's worked example of a couple leaving on 31 May
// 2026 (zh-2026-guide-unterjaehrig p. 33 to 38, 150 of 360 days) reduces the bike flat (700 to 292),
// the yearly maximum of the meals (1'600 to 667), the insurance maximums (5'800 and 2 x 1'300 to
// 2'417 and 1'083), the two-earner deduction (6'200 to 2'583) and the child deductions (18'800 to
// 7'833), to the nearest franc, in both columns, and leaves pillar 3a (7'258) and the party
// payments as they are. The 3 % of the salary has no lower limit reached there. The other yearly
// amounts of the same kinds (its minimum and maximum, the commuting and childcare maximums, the side
// job's flat) are reduced the same way.
//
// The tax bill (Weisung ZStB 173.1, zh-na-tariff-weisung-steuerrechnungen-zstb-173-1): 360 days a
// year, 30 a month (Rz 47, p. 8); the rate of the income for the rate in percent to three decimals,
// the rest dropped (Rz 67, p. 11), times the taxable income (Rz 68), to whole francs down (Rz 71);
// the Personalsteuer in proportion (Rz 77, p. 12 and 13).
import { forPeriod, type PartYear, type PartYearLaw } from '@taxpresso/rules-ch';
import type { ZurichCantonal } from './canton.js';
import type { ZhYearParams } from './params.js';

const LAW = 'zh-2026-law-steuergesetz-631-1-stand-2026';
const BILL = 'zh-na-tariff-weisung-steuerrechnungen-zstb-173-1';
/** The worked example's cut amounts. */
const EXAMPLE = 'zh-2026-guide-unterjaehrig p. 36 and 37';

export const ZH_PART_YEAR: PartYearLaw<ZurichCantonal> = {
  name: {
    en: 'The canton of Zurich',
    fr: 'Le canton de Zurich',
    de: 'Der Kanton Zürich',
    it: 'Il Canton Zurigo',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 49 Abs. 3 and 4 (p. 26)`,
    social: `${LAW} § 34 Abs. 2 and 3 (p. 20)`,
    limits: EXAMPLE,
    wealth: `${LAW} § 51 Abs. 1 and 3 (p. 26); ${BILL} Rz 47 (p. 8)`,
    arrival: 'zh-2025-guide-natuerliche-personen p. 5 to 7',
    departure: 'zh-2026-guide-unterjaehrig p. 4 and 6',
  },
  limitsSpelledOut: true,
  daysSpelledOut: true,
  yearCantonal: (c, year) =>
    c.childcare ? { ...c, childcare: c.childcare.map((a) => a && year(a)) } : c,
};

/** The rate in percent, to three decimals, the rest dropped (Rz 67). */
export const ZH_RATE = {
  decimals: 3,
  source: `${BILL} Rz 67 and 68 (p. 11)`,
} as const;

/** The Personalsteuer in proportion to the days (Rz 77; how it is rounded isn't said). */
export const ZH_PERSONAL_TAX_DAYS = `${BILL} Rz 77 (p. 12 and 13)`;

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function zhPeriodParams(P: ZhYearParams, py: PartYear): ZhYearParams {
  const A = P.amounts;
  const { limits, social } = ZH_PART_YEAR.sources;
  return {
    ...P,
    amounts: {
      ...A,
      commuteBike: forPeriod(A.commuteBike, py, limits, (v, d) => d(v)),
      commuteMax: forPeriod(A.commuteMax, py, limits, (v, d) => d(v)),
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
        ...v,
        married: d(v.married),
        other: d(v.other),
        perChild: each(v.perChild),
      })),
      childcareMax: forPeriod(A.childcareMax, py, limits, (v, d) => d(v)),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      child: forPeriod(A.child, py, social, (v, _, each) => each(v)),
    },
  };
}

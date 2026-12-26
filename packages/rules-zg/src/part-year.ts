// A year of arrival from abroad or of departure abroad in Zug (unterjährige Steuerpflicht): what its
// documents say, for the two runs of packages/rules-ch (core/part-year.ts).
//
// The law (StG): the tax on the income of the period, its rate from an income converted to twelve
// months for what comes regularly, one-off income not converted (§ 46 Abs. 3), the deductions
// likewise (Abs. 4); the social deductions in proportion, in full for the rate, the maximum of the
// deduction for own care too (§ 33 Abs. 4); wealth at the end of the year or of the liability, its
// tax for that time only (§ 48 Abs. 1 and 3). The guide: only the income of securities falling due
// in the period (p. 24), the flat professional costs in proportion (p. 32). Neither lists what comes
// regularly, nor names benefits replacing a salary, nor says how days are counted.
//
// The pensioners' deduction (406) depends on the net income: for the period it is the full year's in
// proportion (yearShare in ./compute.ts), as § 33 Abs. 4 says.
import { forPeriod, type PartYear, type PartYearLaw, type Text } from '@taxpresso/rules-ch';
import type { ZugCantonal } from './canton.js';
import type { ZgYearParams } from './params.js';

const LAW = 'zg-2026-law-steuergesetz';
const GUIDE = 'zg-2025-guide-wegleitung';
const NB = '\u00a0';

/** The most days driven to work the 2025 guide counts (p. 32). */
const YEAR_DAYS = 220;
/** A yearly number of days, in proportion. */
const count = (days: number, py: PartYear) => Math.round((days * py.days) / 360);

export const ZG_PART_YEAR: PartYearLaw<ZugCantonal> = {
  name: {
    en: 'The canton of Zug',
    fr: 'Le canton de Zoug',
    de: 'Der Kanton Zug',
    it: 'Il Canton Zugo',
  },
  rateTerm: 'satzbestimmendes Einkommen',
  sources: {
    income: `${LAW} § 46 Abs. 3 and 4 (p. 31)`,
    social: `${LAW} § 33 Abs. 4 (p. 25)`,
    limits: `${LAW} § 46 Abs. 4 (p. 31); ${GUIDE} p. 32`,
    wealth: `${LAW} § 48 Abs. 1 and 3 (p. 32)`,
    arrival: `${LAW} § 11 Abs. 1 (p. 6); ${GUIDE} p. 24`,
    departure: `${LAW} § 11 Abs. 2 (p. 6); ${GUIDE} p. 9 and 24`,
  },
  limitsSpelledOut: false,
  daysSpelledOut: false,
  costsByWork: `${GUIDE} p. 32`,
  yearCantonal: (c, year) => ({
    ...c,
    ...(c.rent ? { rent: year(c.rent) } : {}),
    ...(c.childcare ? { childcare: c.childcare.map((a) => a && year(a)) } : {}),
  }),
  // No 2026 document says how many working days count (./2026/amounts.ts): above the 2025 guide's 220
  // a year, for the days of the period, the engine computes no tax.
  refuse: (input, py) =>
    input.taxYear === 2026 &&
    input.people.some(
      (p) =>
        (p.commuteMode?.by === 'car' || p.commuteMode?.by === 'motorbike') &&
        p.commuteMode.transitUsable === false &&
        Math.round(((p.commuteMode.days ?? 0) * 360) / py.days) > YEAR_DAYS,
    )
      ? [drivingDays(count(YEAR_DAYS, py))]
      : [],
};

const drivingDays = (max: number): Required<Text> => ({
  en: `Travel to work by car or motorbike on more than ${max} days in your time here: the 2025 guide counts at most ${YEAR_DAYS} days a year, and no 2026 document says how many count. The tax is not computed. Give ${max} days at most, or ask the Steuerverwaltung.`,
  fr: `Trajets en voiture ou moto plus de ${max} jours pendant votre période ici${NB}: le guide 2025 compte au plus ${YEAR_DAYS} jours par an, et aucun document 2026 ne dit combien comptent. L’impôt n’est pas calculé. Indiquez ${max} jours au plus, ou demandez à l’administration fiscale (Steuerverwaltung).`,
  de: `Arbeitsweg mit Auto oder Motorrad an mehr als ${max} Tagen in deiner Zeit hier: Die Wegleitung 2025 zählt höchstens ${YEAR_DAYS} Tage im Jahr, und kein Dokument für 2026 sagt, wie viele zählen. Die Steuer wird nicht berechnet. Gib höchstens ${max} Tage an oder frag die Steuerverwaltung.`,
  it: `Tragitto casa-lavoro in auto o moto per più di ${max} giorni nel tuo periodo qui: la guida 2025 conta al massimo ${YEAR_DAYS} giorni all’anno, e nessun documento per il 2026 dice quanti ne contano. L’imposta non è calcolata. Indica al massimo ${max} giorni, o chiedi all’amministrazione fiscale (Steuerverwaltung).`,
});

/** The constants of the period: the yearly amounts cut to the days, the rest as for a year. */
export function zgPeriodParams(P: ZgYearParams, py: PartYear): ZgYearParams {
  const A = P.amounts;
  const { limits, social } = ZG_PART_YEAR.sources;
  return {
    ...P,
    amounts: {
      ...A,
      travel: forPeriod(A.travel, py, limits, (v, d) => ({
        ...v,
        max: d(v.max),
        bikePerYear: d(v.bikePerYear),
        maxDays: v.maxDays === null ? null : count(v.maxDays, py),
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
        marriedNone: d(v.marriedNone),
        other: d(v.other),
        otherNone: d(v.otherNone),
        perChild: each(v.perChild),
      })),
      childcare: forPeriod(A.childcare, py, limits, (v, d) => d(v)),
      twoEarner: forPeriod(A.twoEarner, py, limits, (v, d) => d(v)),
      personal: forPeriod(A.personal, py, social, (v, d) => ({
        large: d(v.large),
        small: d(v.small),
      })),
      child: forPeriod(A.child, py, social, (v, _, each) => ({
        base: each(v.base),
        from15: each(v.from15),
      })),
      ownCare: forPeriod(A.ownCare, py, social, (v, _, each) => each(v)),
      rent: forPeriod(A.rent, py, social, (v, d) => ({ ...v, max: d(v.max) })),
    },
  };
}

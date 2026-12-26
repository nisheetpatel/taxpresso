// A year of arrival from abroad or of departure abroad, the part every canton shares beside the
// federal tax (../ifd/part-year.ts). The cantons' laws say the same thing, each in its own article,
// as the harmonisation law asks: the income of the period of tax liability is taxed, at the rate of
// a full year's income (periodic income converted to twelve months, the rest as it is; the
// deductions the same way); the social deductions are given in proportion and count in full for the
// rate; wealth is what it is at the end of the liability, and its tax is due for the days.
//
// How it is computed: the canton's own rules run twice (partYearReturn). The year: what is earned or
// paid by the month converted to a year (yearHousehold), every deduction at its full amount; its
// taxable income is the income for the rate (satzbestimmendes Einkommen, revenu déterminant le
// taux, reddito determinante per l'aliquota). The period: the amounts as they are, with the yearly
// amounts the canton's documents reduce in proportion (`run` given to the canton's engine); its
// taxable income is taxed at the year's rate (yearRateLine) and its wealth tax is due for the days
// (forDaysTax). So each canton adds only what its law says: which amounts are reduced, how its rate and
// its tax are rounded, where it is written (PartYearLaw).
//
// What the documents don't settle fails closed, each case with its reason in plain words
// (partYearRefusals): never a full year's tax, never a guess.
import { ifdTax } from '../ifd/assess.js';
import { isBikeFlatNote } from '../ifd/items.js';
import { ifdParamsFor, type IfdParams } from '../ifd/params.js';
import {
  ifdPartYearParams,
  ifdTaxPartYear,
  forDays,
  forDaysEach,
  partYear,
  toYear,
  type PartYear,
} from '../ifd/part-year.js';
import { chf, Trace } from './calc.js';
import type { Cited } from './cited.js';
import type {
  Amount,
  EmploymentInput,
  HouseholdInput,
  IfdScale,
  IfdTax,
  Line,
  PersonInput,
  TaxResult,
  Text,
} from './types.js';

const NB = ' ';
type Words = Required<Text>;
const w = (en: string, fr: string, de: string, it: string): Words => ({ en, fr, de, it });

/** What a canton's documents say about part of a year, with where they say it. */
export interface PartYearLaw<Cantonal = unknown> {
  /** The canton as the subject of a sentence: "The canton of Zurich", "Le canton de Zurich". */
  name: Words;
  /** The official term of the income for the rate, in the canton's language. */
  rateTerm: string;
  sources: {
    /** The income of the period at the rate of a full year's. */
    income: string;
    /** The social deductions in proportion, in full for the rate. */
    social: string;
    /** The yearly flat amounts and maximums reduced in proportion. */
    limits: string;
    /** Wealth at the end of the liability, its tax for the days. */
    wealth: string;
    /** The guide's page on arriving, and the one on leaving. */
    arrival: string;
    departure: string;
  };
  /**
   * The yearly flat amounts and maximums of the general deductions (premiums, work costs, childcare,
   * two earners): reduced as a document of the canton says it (true), or by the law's analogy
   * between income and deductions only, which is then listed as not spelled out.
   */
  limitsSpelledOut: boolean;
  /**
   * Days counted 30 to a month, 360 to a year: a document of the canton says it (true), none does
   * (false), or its documents disagree (what the result then says).
   */
  daysSpelledOut: boolean | Words;
  /**
   * Benefits replacing a salary are periodic income in a document of the canton (its page). Absent:
   * no document says so, and a year with such benefits is not computed.
   */
  benefits?: string;
  /** Debt interest is a periodic cost, converted to a year (its page). Absent: as it is. */
  debtInterest?: string;
  /**
   * Costs that a document of the canton counts as they are for the rate, although they may be paid
   * by the month (its page): childcare, professional costs with their receipts, the interest of
   * loans (not a mortgage: a home isn't computed for part of a year).
   */
  asPaid?: string;
  /**
   * The flat work costs follow the days worked rather than the days of tax liability (its page): the
   * day the job started isn't asked, so it is said.
   */
  costsByWork?: string;
  /** Converts what is paid by the month in the canton's own part (rent, childcare per child). */
  yearCantonal?: (c: Cantonal, year: (a: Amount) => Amount) => Cantonal;
  /** What the canton's documents leave open for this household: no tax then, and why. */
  refuse?: (input: HouseholdInput<Cantonal>, py: PartYear) => Words[];
}

/** What the canton's engine is given for the period: the days and the year's own result. */
export interface PartYearRun<R extends TaxResult = TaxResult> {
  py: PartYear;
  year: R;
}

// ---- The year, for the rate --------------------------------------------------------------------

/**
 * An amount converted to a year (x 360 / days), except the part that isn't periodic (`once`), kept
 * as it is.
 */
function yearly(a: Amount, py: PartYear, once = 0): Amount {
  return { ...a, value: toYear(a.value - once, py.days) + once };
}

function yearEmployment(e: EmploymentInput, py: PartYear): EmploymentInput {
  const gross = e.gross.value;
  const once = Math.min(gross, e.nonPeriodic?.value ?? 0);
  // The contributions taken on a bonus follow it, in the same share of the pay.
  const share = (a: Amount) => (once > 0 && gross > 0 ? Math.round((a.value * once) / gross) : 0);
  return {
    ...e,
    gross: yearly(e.gross, py, once),
    ...(e.socialContributions
      ? { socialContributions: yearly(e.socialContributions, py, share(e.socialContributions)) }
      : {}),
    ...(e.pensionFund ? { pensionFund: yearly(e.pensionFund, py, share(e.pensionFund)) } : {}),
  };
}

const PERSON_MONTHLY = [
  'replacementIncome',
  'unemploymentBenefits',
  'pensionAvs',
  'pensionOccupational',
  'pensionOther',
  'alimonyReceived',
  'commuteCost',
  'otherProfessionalCosts',
] as const satisfies readonly (keyof PersonInput)[];

const HOUSEHOLD_MONTHLY = [
  'healthPremiums',
  'accidentPremiums',
  'healthSubsidy',
  'childcare',
  'alimonyPaid',
  'childSupportPaid',
  'childSupportReceived',
] as const;

/** What a canton may count as paid once (PartYearLaw.asPaid). */
const AS_PAID: ReadonlySet<string> = new Set(['otherProfessionalCosts', 'childcare']);

/** The given fields converted to a year, the others as they are. */
function convert<T extends object>(o: T, keys: readonly (keyof T)[], py: PartYear): T {
  const out = { ...o };
  for (const k of keys) {
    const a = o[k] as Amount | undefined;
    if (a) out[k] = yearly(a, py) as T[typeof k];
  }
  return out;
}

/**
 * The household of the year, for the rate: what is earned or paid by the month converted to twelve
 * months (salary with its contributions and work costs, benefits, pensions, alimony, health and
 * accident premiums, childcare), the rest as it is (a bonus, pillar 3a, buy-ins, training, medical
 * costs, donations, the income of savings, wealth). Without its period, so a full year's rules apply.
 */
export function yearHousehold<C>(
  input: HouseholdInput<C>,
  py: PartYear,
  law: Pick<PartYearLaw<C>, 'asPaid' | 'debtInterest' | 'yearCantonal'>,
): HouseholdInput<C> {
  const days = (n: number) => Math.round((n * 360) / py.days);
  const monthly = <K extends string>(keys: readonly K[]) =>
    law.asPaid ? keys.filter((k) => !AS_PAID.has(k)) : keys;
  const out: HouseholdInput<C> = {
    ...input,
    people: input.people.map((p) => ({
      ...convert(p, monthly(PERSON_MONTHLY), py),
      ...(p.employments ? { employments: p.employments.map((e) => yearEmployment(e, py)) } : {}),
      ...(p.commuteMode?.days !== undefined
        ? { commuteMode: { ...p.commuteMode, days: days(p.commuteMode.days) } }
        : {}),
      ...(p.mealDays !== undefined ? { mealDays: days(p.mealDays) } : {}),
    })),
    ...(input.children
      ? {
          children: input.children.map((c) =>
            c.childcare && !law.asPaid ? { ...c, childcare: yearly(c.childcare, py) } : c,
          ),
        }
      : {}),
    ...(input.household
      ? {
          household: convert(
            input.household,
            [
              ...monthly(HOUSEHOLD_MONTHLY),
              ...(law.debtInterest ? (['debtInterest'] as const) : []),
            ],
            py,
          ),
        }
      : {}),
    ...(input.cantonal !== undefined && law.yearCantonal
      ? { cantonal: law.yearCantonal(input.cantonal, (a) => yearly(a, py)) }
      : {}),
  };
  delete out.period;
  return out;
}

// ---- The yearly amounts for the period ---------------------------------------------------------

/**
 * A yearly constant for the days of tax liability, with the rule cited: `f` says which of its amounts
 * are reduced, `d` to the franc, `each` to the centime for an amount per child (forDaysEach).
 */
export function forPeriod<P extends Cited<unknown>>(
  p: P,
  py: PartYear,
  source: string,
  f: (v: P['value'], d: (c: number) => number, each: (c: number) => number) => P['value'],
): P {
  return {
    ...p,
    value: f(
      p.value,
      (c) => forDays(c, py.days),
      (c) => forDaysEach(c, py.days),
    ),
    source: `${p.source}; ${source}`,
  };
}

/**
 * A deduction that depends on the income of the year (a low-income or a housing deduction, one cut
 * above an income): for the period, the full year's as computed for the rate, in proportion to the
 * days. Undefined when the year has none.
 */
export function yearShare(
  year: Line | undefined,
  py: PartYear,
  source: string,
): { trace: Trace; amount: number; how: Text } | undefined {
  if (!year?.amount) return undefined;
  const full = Math.abs(year.amount);
  const amount = forDays(full, py.days);
  if (!amount) return undefined;
  return {
    trace: new Trace().src(...year.sources, source).from(year),
    amount: Math.sign(year.amount) * amount,
    how: {
      en: `${chf(full)} for a full year${daysText(py).en}: ${chf(amount)}.`,
      fr: `${chf(full)} pour une année entière${daysText(py).fr}${NB}: ${chf(amount)}.`,
      de: `${chf(full)} für ein ganzes Jahr${daysText(py).de}: ${chf(amount)}.`,
      it: `${chf(full)} per un anno intero${daysText(py).it}: ${chf(amount)}.`,
    },
  };
}

/** Where a canton's maximum tax may apply in part of a year, and its documents don't say how. */
export const PART_YEAR_MAXIMUM: Words = w(
  'A legal maximum on the tax may apply to you, and your canton’s documents don’t say how it is worked out for part of a year. The tax is not computed.',
  `Un maximum légal de l’impôt peut s’appliquer à vous, et les documents de votre canton ne disent pas comment il se calcule pour une partie de l’année. L’impôt n’est pas calculé.`,
  'Eine gesetzliche Höchstbelastung kann für dich gelten, und die Dokumente deines Kantons sagen nicht, wie sie für einen Teil des Jahres berechnet wird. Die Steuer wird nicht berechnet.',
  'Un massimo legale dell’imposta può valere per te, e i documenti del tuo Cantone non dicono come si calcola per una parte dell’anno. L’imposta non è calcolata.',
);

/** Where that maximum is applied in proportion to the days, like the wealth tax it limits. */
export const PART_YEAR_MAXIMUM_DAYS: Words = w(
  'The legal maximum of the wealth tax is taken for your days here, like the tax itself: your canton’s documents don’t spell it out.',
  'Le maximum légal de l’impôt sur la fortune est compté pour vos jours ici, comme l’impôt lui-même : les documents de votre canton ne le précisent pas.',
  'Die Höchstbelastung der Vermögenssteuer zählt für deine Tage hier, wie die Steuer selbst: Die Dokumente deines Kantons sagen es nicht ausdrücklich.',
  'Il massimo legale dell’imposta sulla sostanza è contato per i tuoi giorni qui, come l’imposta stessa: i documenti del tuo Cantone non lo precisano.',
);

/** The federal amounts of the year, reduced for the period when there is one. */
export function ifdParamsOf(taxYear: number, run?: PartYearRun): IfdParams {
  const F = ifdParamsFor(taxYear);
  return run ? ifdPartYearParams(F, run.py, taxYear) : F;
}

/** The federal tax on a taxable income: a full year's, or a period's at a full year's rate. */
export function ifdTaxOf(
  F: IfdParams,
  taxable: Line,
  scale: IfdScale,
  childReductions: number,
  scaleSources: readonly string[],
  taxYear: number,
  run?: PartYearRun,
): IfdTax {
  if (!run) return ifdTax(F, taxable, scale, childReductions, scaleSources);
  // Not computed for the year: not for the period either (partYearReturn drops it).
  const rate = run.year.ifd?.taxableIncome ?? taxable;
  return ifdTaxPartYear(F, taxable, rate, scale, childReductions, taxYear, scaleSources);
}

// ---- The tax at a year's rate ------------------------------------------------------------------

/** a1 x a2 x ... / (b1 x b2 x ...) to a multiple of `step`, exactly (products can pass 2^53). */
export function mulDiv(
  over: readonly number[],
  under: readonly number[],
  step: number,
  round: 'down' | 'near',
): number {
  const n = over.reduce((p, x) => p * BigInt(x), 1n);
  const d = under.reduce((p, x) => p * BigInt(x), 1n) * BigInt(step);
  return Number(round === 'down' ? n / d : (2n * n + d) / (2n * d)) * step;
}

/** "4.125 %", trailing zeros dropped; French and Italian with a comma, and an unbreakable space. */
function rateText(scaled: number, decimals: number): Text {
  const s = (scaled / 10 ** decimals).toFixed(decimals).replace(/\.?0+$/, '');
  return {
    en: `${s} %`,
    fr: `${s.replace('.', ',')}${NB}%`,
    de: `${s} %`,
    it: `${s.replace('.', ',')} %`,
  };
}

export interface YearRate {
  /** The income of the period, and the year's (for the rate). */
  base: Line;
  year: Line;
  /** The tariff takes incomes in whole units of this many centimes. */
  unit: number;
  /** The tariff's tax on an income in whole units, as a fraction of centimes. */
  tariff: (centimes: number) => readonly [number, number];
  /** The tariff's name in a sentence: "basic tariff (Grundtarif)". */
  tariffName: Text;
  /** What `year` is, when it isn't simply the year's income: "a full year’s income per part". */
  yearName?: Text;
  /** The rate in percent has this many decimals; absent: the documents don't round it. */
  decimals?: number;
  rateRound?: 'down' | 'near';
  /** The tax is rounded to a multiple of this many centimes. */
  step: number;
  round: 'down' | 'near';
  label: Text;
  sources: readonly string[];
}

/** The tax on the income of the period at the rate the tariff gives on the year's income. */
export function yearRateLine(r: YearRate): Line {
  const whole = (c: number) => Math.floor(Math.max(0, c) / r.unit) * r.unit;
  const here = whole(r.base.amount);
  const at = whole(r.year.amount);
  const [num, den] = r.tariff(at);
  const shown = r.decimals ?? 4;
  // The rate in percent, as a whole number of its last decimal.
  const rate =
    at > 0
      ? mulDiv(
          [num, 100, 10 ** shown],
          [den, at],
          1,
          r.decimals === undefined ? 'near' : (r.rateRound ?? 'near'),
        )
      : 0;
  const amount =
    at === 0
      ? 0
      : r.decimals === undefined
        ? mulDiv([here, num], [den, at], r.step, r.round)
        : mulDiv([here, rate], [100, 10 ** r.decimals], r.step, r.round);
  const pc = rateText(rate, shown);
  const on = r.yearName ?? {
    en: 'a full year’s income',
    fr: 'un revenu annuel',
    de: 'dem Einkommen eines ganzen Jahres',
    it: 'un reddito annuo',
  };
  return new Trace()
    .src(...r.sources)
    .from(r.base, r.year)
    .line(amount, r.label, {
      en: `On ${on.en} of ${chf(at)}, the ${r.tariffName.en} takes ${pc.en}; ${chf(here)}, the income of your time here, at that rate: ${chf(amount)}.`,
      fr: `Sur ${on.fr} de ${chf(at)}, le ${r.tariffName.fr} prend ${pc.fr}${NB}; ${chf(here)}, votre revenu de la période ici, à ce taux${NB}: ${chf(amount)}.`,
      de: `Auf ${on.de} von ${chf(at)} nimmt der ${r.tariffName.de} ${pc.de}; ${chf(here)}, dein Einkommen der Zeit hier, zu diesem Satz: ${chf(amount)}.`,
      it: `Su ${on.it} di ${chf(at)}, la ${r.tariffName.it} prende il ${pc.it}; ${chf(here)}, il tuo reddito del periodo qui, a questa aliquota: ${chf(amount)}.`,
    });
}

/** A year's tax (a fraction of centimes) for the days of tax liability: x days / 360. */
export function forDaysTax(
  num: number,
  den: number,
  py: PartYear,
  step: number,
  round: 'down' | 'near',
): number {
  return mulDiv([num, py.days], [den, 360], step, round);
}

/** ", for 240 of 360 days", for a line whose yearly tax is due for the days. */
export function daysText(py: PartYear): Text {
  return {
    en: `, for ${py.days} of 360 days`,
    fr: `, pour ${py.days} jours sur 360`,
    de: `, für ${py.days} von 360 Tagen`,
    it: `, per ${py.days} giorni su 360`,
  };
}

/** The day whose wealth counts: 31 December, or the day the tax liability ends. */
export function wealthDay(run: PartYearRun | undefined): Text {
  return run?.py.kind === 'departure'
    ? {
        en: 'on the day you left',
        fr: 'le jour de votre départ',
        de: 'am Tag deiner Abreise',
        it: 'il giorno della tua partenza',
      }
    : { en: 'on 31 December', fr: 'au 31 décembre', de: 'am 31. Dezember', it: 'al 31 dicembre' };
}

// ---- What is refused, and what is said ---------------------------------------------------------

const MONTHS: Record<'en' | 'fr' | 'de' | 'it', readonly string[]> = {
  en: 'January February March April May June July August September October November December'.split(
    ' ',
  ),
  fr: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(
    ' ',
  ),
  de: 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(
    ' ',
  ),
  it: 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(
    ' ',
  ),
};

/** A day in words: "1 April 2026", "1er avril 2026", "1. April 2026", "1° aprile 2026". */
export function dayWords(date: string): Words {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const month = (l: keyof typeof MONTHS) => MONTHS[l][m - 1]!;
  return w(
    `${d} ${month('en')} ${y}`,
    `${d === 1 ? '1er' : d} ${month('fr')} ${y}`,
    `${d}. ${month('de')} ${y}`,
    `${d === 1 ? '1°' : d} ${month('it')} ${y}`,
  );
}

const has = (a: Amount | undefined) => (a?.value ?? 0) > 0;

/** Why this part year can't be prepared, before computing anything (fail closed). */
export function partYearRefusals<C>(
  input: HouseholdInput<C>,
  py: PartYear,
  law: PartYearLaw<C>,
): Text[] {
  const out: Text[] = [...(input.period?.refused ?? [])];
  const left = py.kind === 'departure';
  const no = (what: Words, why: Words) =>
    out.push(
      w(
        `${what.en} in the year you ${left ? 'left Switzerland' : 'arrived from abroad'}: ${why.en} Taxpresso doesn’t prepare it yet, so no tax is computed.`,
        `${what.fr}, l’année de votre ${left ? 'départ de Suisse' : 'arrivée de l’étranger'}${NB}: ${why.fr} Taxpresso ne le prépare pas encore, aucun impôt n’est donc calculé.`,
        `${what.de} im Jahr deines ${left ? 'Wegzugs ins Ausland' : 'Zuzugs aus dem Ausland'}: ${why.de} Taxpresso bereitet das noch nicht vor, darum wird keine Steuer berechnet.`,
        `${what.it}, nell’anno ${left ? 'della tua partenza dalla Svizzera' : 'del tuo arrivo dall’estero'}: ${why.it} Taxpresso non lo prepara ancora, quindi non è calcolata alcuna imposta.`,
      ),
    );
  const people = input.people;
  if (people.some((p) => p.business || has(p.selfEmploymentProfit))) {
    no(
      w(
        'Self-employment',
        'Une activité indépendante',
        'Eine selbständige Tätigkeit',
        'Un’attività indipendente',
      ),
      w(
        'the business’s accounts close on that day, and its profit is converted to a year by rules of its own.',
        'les comptes se bouclent à cette date et le bénéfice est converti sur une année selon des règles propres.',
        'Der Abschluss wird auf diesen Tag erstellt, und der Gewinn wird nach eigenen Regeln auf ein Jahr umgerechnet.',
        'i conti si chiudono in quel giorno e l’utile è convertito su un anno secondo regole proprie.',
      ),
    );
  }
  if (
    !law.benefits &&
    people.some((p) => has(p.replacementIncome) || has(p.unemploymentBenefits))
  ) {
    no(
      w(
        'Benefits replacing a salary (unemployment, sickness, accident)',
        'Des indemnités (chômage, maladie, accident)',
        'Taggelder (Arbeitslosigkeit, Krankheit, Unfall)',
        'Delle indennità (disoccupazione, malattia, infortunio)',
      ),
      w(
        'your canton’s documents don’t say whether they are converted to a year for the rate.',
        'les documents de votre canton ne disent pas si elles sont converties sur une année pour le taux.',
        'Die Dokumente deines Kantons sagen nicht, ob sie für den Satz auf ein Jahr umgerechnet werden.',
        'i documenti del tuo Cantone non dicono se sono convertite su un anno per l’aliquota.',
      ),
    );
  }
  if (people.some((p) => p.employments?.some((e) => has(e.otherBenefits)))) {
    no(
      w(
        'Capital, participations, board fees or other benefits on a salary certificate (box 4 to 7)',
        'Des prestations en capital, participations, honoraires d’administrateur ou autres prestations sur un certificat de salaire (chiffres 4 à 7)',
        'Kapitalleistungen, Beteiligungsrechte, Verwaltungsratsentschädigungen oder andere Leistungen auf einem Lohnausweis (Ziffern 4 bis 7)',
        'Delle prestazioni in capitale, partecipazioni, indennità di amministratore o altre prestazioni su un certificato di salario (cifre 4 a 7)',
      ),
      w(
        'whether they count as paid once or as part of a yearly income depends on what they are.',
        'selon leur nature, elles comptent comme versées une seule fois ou comme une part d’un revenu annuel.',
        'Je nach Art gelten sie als einmalig oder als Teil eines Jahreseinkommens.',
        'a seconda della loro natura contano come versate una sola volta o come parte di un reddito annuo.',
      ),
    );
  }
  if (has(input.household?.otherIncome)) {
    no(
      w('Other income', 'D’autres revenus', 'Übrige Einkünfte', 'Altri redditi'),
      w(
        'whether they are converted to a year for the rate depends on what they are.',
        'selon leur nature, ils sont convertis ou non sur une année pour le taux.',
        'Je nach Art werden sie für den Satz auf ein Jahr umgerechnet oder nicht.',
        'a seconda della loro natura sono convertiti o no su un anno per l’aliquota.',
      ),
    );
  }
  return [...out, ...(law.refuse?.(input, py) ?? [])];
}

/** What the result says about the part year: how it was computed, and what isn't spelled out. */
export function partYearSaid<C>(
  input: HouseholdInput<C>,
  py: PartYear,
  law: PartYearLaw<C>,
): { assumptions: Text[]; unverified: Text[] } {
  const arrival = py.kind === 'arrival';
  const day = dayWords(arrival ? py.from : py.to);
  const n = law.name;
  const d = py.days;
  const bonus = input.people.some((p) => p.employments?.some((e) => has(e.nonPeriodic)));
  const assumptions: Text[] = [
    arrival
      ? w(
          `You arrived from abroad on ${day.en}: ${lower(n.en)} taxes your income from then to 31 December (${d} of 360 days) at the rate of a full year’s income, and your wealth on 31 December for those days.`,
          `Vous êtes arrivé de l’étranger le ${day.fr}${NB}: ${lower(n.fr)} impose votre revenu de cette date au 31 décembre (${d} jours sur 360) au taux d’un revenu annuel, et votre fortune au 31 décembre pour ces jours.`,
          `Du bist am ${day.de} aus dem Ausland zugezogen: ${lower(n.de)} besteuert dein Einkommen von diesem Tag bis zum 31. Dezember (${d} von 360 Tagen) zum Satz eines ganzen Jahreseinkommens und dein Vermögen am 31. Dezember für diese Tage.`,
          `Sei arrivato dall’estero il ${day.it}: ${lower(n.it)} tassa il tuo reddito da quel giorno al 31 dicembre (${d} giorni su 360) all’aliquota di un reddito annuo, e la tua sostanza al 31 dicembre per quei giorni.`,
        )
      : w(
          `You left Switzerland on ${day.en}: ${lower(n.en)} taxes your income from 1 January to then (${d} of 360 days) at the rate of a full year’s income, and your wealth on the day you left for those days. Give your accounts and debts on that day, not on 31 December.`,
          `Vous avez quitté la Suisse le ${day.fr}${NB}: ${lower(n.fr)} impose votre revenu du 1er janvier à cette date (${d} jours sur 360) au taux d’un revenu annuel, et votre fortune au jour du départ pour ces jours. Indiquez vos comptes et vos dettes à cette date, pas au 31 décembre.`,
          `Du hast die Schweiz am ${day.de} verlassen: ${lower(n.de)} besteuert dein Einkommen vom 1. Januar bis zu diesem Tag (${d} von 360 Tagen) zum Satz eines ganzen Jahreseinkommens und dein Vermögen am Tag des Wegzugs für diese Tage. Gib deine Konten und Schulden an diesem Tag an, nicht am 31. Dezember.`,
          `Hai lasciato la Svizzera il ${day.it}: ${lower(n.it)} tassa il tuo reddito dal 1° gennaio a quel giorno (${d} giorni su 360) all’aliquota di un reddito annuo, e la tua sostanza al giorno della partenza per quei giorni. Indica i tuoi conti e debiti a quel giorno, non al 31 dicembre.`,
        ),
    law.asPaid
      ? w(
          `For the rate (${law.rateTerm}), what is earned or paid by the month counts for a full year: salary with its contributions and flat work costs, pensions, benefits, alimony, premiums. What is paid once (a bonus, pillar 3a, a pension fund buy-in, medical costs, donations), work costs with receipts, childcare, the interest of loans and the income of your savings count as they are.`,
          `Pour le taux (${law.rateTerm}), ce qui est gagné ou payé chaque mois compte pour une année entière${NB}: le salaire avec ses cotisations et ses frais professionnels forfaitaires, les rentes, les indemnités, les pensions alimentaires, les primes. Ce qui est versé une seule fois (bonus, 3e pilier A, rachat de prévoyance, frais médicaux, dons), les frais professionnels effectifs, les frais de garde, les intérêts de prêts et le rendement de votre épargne comptent tels quels.`,
          `Für den Satz (${law.rateTerm}) zählt für ein ganzes Jahr, was jeden Monat verdient oder bezahlt wird: Lohn mit Beiträgen und pauschalen Berufskosten, Renten, Taggelder, Alimente, Prämien. Was einmal bezahlt wird (Bonus, Säule 3a, Einkauf in die Pensionskasse, Krankheitskosten, Spenden), Berufskosten mit Belegen, Kinderbetreuung, Zinsen von Krediten und der Ertrag deiner Ersparnisse zählen, wie sie sind.`,
          `Per l’aliquota (${law.rateTerm}), ciò che è guadagnato o pagato ogni mese conta per un anno intero: salario con i suoi contributi e le spese professionali forfettarie, rendite, indennità, alimenti, premi. Ciò che è versato una sola volta (bonus, pilastro 3a, riscatto della cassa pensione, spese mediche, doni), le spese professionali con le ricevute, la cura dei figli, gli interessi di prestiti e il reddito dei tuoi risparmi contano così come sono.`,
        )
      : w(
          `For the rate (${law.rateTerm}), what is earned or paid by the month counts for a full year: salary with its contributions and work costs, pensions, benefits, alimony, premiums, childcare. What is paid once (a bonus, pillar 3a, a pension fund buy-in, medical costs, donations) and the income of your savings count as they are.`,
          `Pour le taux (${law.rateTerm}), ce qui est gagné ou payé chaque mois compte pour une année entière${NB}: le salaire avec ses cotisations et ses frais professionnels, les rentes, les indemnités, les pensions alimentaires, les primes, les frais de garde. Ce qui est versé une seule fois (bonus, 3e pilier A, rachat de prévoyance, frais médicaux, dons) et le rendement de votre épargne comptent tels quels.`,
          `Für den Satz (${law.rateTerm}) zählt für ein ganzes Jahr, was jeden Monat verdient oder bezahlt wird: Lohn mit Beiträgen und Berufskosten, Renten, Taggelder, Alimente, Prämien, Kinderbetreuung. Was einmal bezahlt wird (Bonus, Säule 3a, Einkauf in die Pensionskasse, Krankheitskosten, Spenden) und der Ertrag deiner Ersparnisse zählen, wie sie sind.`,
          `Per l’aliquota (${law.rateTerm}), ciò che è guadagnato o pagato ogni mese conta per un anno intero: salario con i suoi contributi e le spese professionali, rendite, indennità, alimenti, premi, cura dei figli. Ciò che è versato una sola volta (bonus, pilastro 3a, riscatto della cassa pensione, spese mediche, doni) e il reddito dei tuoi risparmi contano così come sono.`,
        ),
    w(
      `Yearly flat deductions, their maximums and the deductions for children and couples are reduced to ${d} of 360 days; for the rate they count in full. The pillar 3a maximum stays the whole year’s.`,
      `Les forfaits annuels, leurs maximums et les déductions pour enfants et pour couple sont réduits à ${d} jours sur 360${NB}; pour le taux, ils comptent en entier. Le maximum du 3e pilier A reste celui de l’année entière.`,
      `Jahrespauschalen, ihre Höchstbeträge und die Abzüge für Kinder und Ehepaare werden auf ${d} von 360 Tagen gekürzt; für den Satz zählen sie voll. Das Maximum der Säule 3a bleibt das des ganzen Jahres.`,
      `Le deduzioni forfettarie annue, i loro massimi e le deduzioni per figli e coniugi sono ridotti a ${d} giorni su 360; per l’aliquota contano per intero. Il massimo del pilastro 3a resta quello dell’anno intero.`,
    ),
  ];
  const unverified: Text[] = [];
  if (typeof law.daysSpelledOut === 'object') unverified.push(law.daysSpelledOut);
  else if (!law.daysSpelledOut) {
    unverified.push(
      w(
        'Days are counted 30 to a month and 360 to a year, as for the federal tax: your canton’s documents don’t say how.',
        `Les jours sont comptés à 30 par mois et 360 par an, comme pour l’impôt fédéral${NB}: les documents de votre canton ne le précisent pas.`,
        'Die Tage zählen 30 pro Monat und 360 pro Jahr, wie bei der Bundessteuer: Die Dokumente deines Kantons sagen nicht, wie gezählt wird.',
        'I giorni sono contati 30 al mese e 360 all’anno, come per l’imposta federale: i documenti del tuo Cantone non lo precisano.',
      ),
    );
  }
  if (!law.limitsSpelledOut) {
    unverified.push(
      w(
        'Your canton’s law treats deductions like income for part of a year, without naming each one: Taxpresso reduces every yearly flat amount and maximum in proportion, except pillar 3a’s.',
        `La loi de votre canton traite les déductions comme les revenus pour une partie de l’année, sans les nommer une à une${NB}: Taxpresso réduit chaque forfait et chaque maximum annuel en proportion, sauf celui du 3e pilier A.`,
        'Das Gesetz deines Kantons behandelt Abzüge bei einem Teil des Jahres wie Einkünfte, ohne jeden zu nennen: Taxpresso kürzt jede Jahrespauschale und jeden Höchstbetrag anteilsmässig, ausser dem der Säule 3a.',
        'La legge del tuo Cantone tratta le deduzioni come i redditi per una parte dell’anno, senza nominarle una a una: Taxpresso riduce in proporzione ogni importo forfettario e ogni massimo annuo, tranne quello del pilastro 3a.',
      ),
    );
  }
  if (law.costsByWork) {
    assumptions.push(
      w(
        'The flat work costs count for all your days here. If your job covers fewer of them, your canton reduces them to the time you worked.',
        'Le forfait des frais professionnels compte pour tous vos jours ici. Si votre emploi en couvre moins, votre canton le réduit à la durée du travail.',
        'Die Berufskostenpauschale zählt für alle deine Tage hier. Deckt deine Stelle weniger davon ab, kürzt dein Kanton sie auf die Dauer der Arbeit.',
        'Le spese professionali forfettarie contano per tutti i tuoi giorni qui. Se il tuo impiego ne copre meno, il tuo Cantone le riduce alla durata del lavoro.',
      ),
    );
  }
  if (bonus) {
    unverified.push(
      w(
        'A bonus (box 3 of the salary certificate) isn’t converted to a year. The contributions on it aren’t shown apart: Taxpresso takes the same share of them as the bonus is of your pay.',
        `Un bonus (chiffre 3 du certificat de salaire) n’est pas converti sur une année. Les cotisations prélevées dessus ne sont pas indiquées à part${NB}: Taxpresso en prend la même part que le bonus dans votre salaire.`,
        'Ein Bonus (Ziffer 3 des Lohnausweises) wird nicht auf ein Jahr umgerechnet. Die Beiträge darauf sind nicht einzeln ausgewiesen: Taxpresso nimmt davon denselben Anteil wie der Bonus am Lohn.',
        'Un bonus (cifra 3 del certificato di salario) non è convertito su un anno. I contributi prelevati su di esso non sono indicati a parte: Taxpresso ne prende la stessa quota del bonus sul tuo salario.',
      ),
    );
  }
  if (input.household?.debtInterest && !law.debtInterest && !law.asPaid) {
    unverified.push(
      w(
        'Debt interest counts as it is for the rate; interest due every month or quarter would be converted to a year.',
        `Les intérêts de dettes comptent tels quels pour le taux${NB}; des intérêts dus chaque mois ou chaque trimestre seraient convertis sur une année.`,
        'Schuldzinsen zählen für den Satz, wie sie sind; monatlich oder vierteljährlich fällige Zinsen würden auf ein Jahr umgerechnet.',
        'Gli interessi passivi contano così come sono per l’aliquota; interessi dovuti ogni mese o trimestre sarebbero convertiti su un anno.',
      ),
    );
  }
  return { assumptions, unverified };
}

/** "The canton of Zurich" within a sentence: "the canton of Zurich". */
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---- The two runs ------------------------------------------------------------------------------

/** The income for the rate, as the result shows it. */
function rateLine(
  year: Line,
  py: PartYear,
  law: Pick<PartYearLaw, 'sources' | 'rateTerm'>,
  tax: 'icc' | 'ifd',
): Line {
  const which = tax === 'icc' ? ['', ''] : [', federal tax', ', impôt fédéral'];
  return new Trace()
    .src(tax === 'icc' ? law.sources.income : 'ch-na-law-lifd art. 40 al. 3 (p. 33)')
    .from(year)
    .line(
      year.amount,
      {
        en: `Taxable income of a full year, for the rate (${law.rateTerm})${which[0]}`,
        fr: `Revenu imposable d’une année entière, pour le taux (${law.rateTerm})${which[1]}`,
        de: `Steuerbares Einkommen eines ganzen Jahres, für den Satz (${law.rateTerm})${tax === 'icc' ? '' : ', direkte Bundessteuer'}`,
        it: `Reddito imponibile di un anno intero, per l’aliquota (${law.rateTerm})${tax === 'icc' ? '' : ', imposta federale'}`,
      },
      {
        en: `Your income of ${py.days} of 360 days, with what is earned or paid by the month converted to a full year: ${chf(year.amount)}.`,
        fr: `Votre revenu de ${py.days} jours sur 360, ce qui est gagné ou payé chaque mois étant converti sur une année entière${NB}: ${chf(year.amount)}.`,
        de: `Dein Einkommen von ${py.days} von 360 Tagen, wobei auf ein ganzes Jahr umgerechnet ist, was monatlich verdient oder bezahlt wird: ${chf(year.amount)}.`,
        it: `Il tuo reddito di ${py.days} giorni su 360, con ciò che è guadagnato o pagato mensilmente convertito su un anno intero: ${chf(year.amount)}.`,
      },
    );
}

const add = (list: readonly Text[], more: readonly Text[]) => [
  ...list,
  ...more.filter((m) => !list.some((x) => x.en === m.en)),
];

/**
 * A canton's return for a household here all year or part of it: `compute` is the canton's engine,
 * run once for a full year, twice for part of one (the year for the rate, then the period with
 * `run`). A period of 360 days is a full year. Refused, or a year the engine can't compute: no tax,
 * with the reasons.
 */
export function partYearReturn<C, R extends TaxResult>(
  input: HouseholdInput<C>,
  law: PartYearLaw<C>,
  compute: (input: HouseholdInput<C>, run?: PartYearRun<R>) => R,
): R {
  if (!input.period) return compute(input);
  const whole: HouseholdInput<C> = { ...input };
  delete whole.period;
  const { kind, date } = input.period;
  const py = partYear(input.taxYear, kind, date);
  const refusals = partYearRefusals(input, py, law);
  if (py.days === 360 && !input.period.refused?.length) return compute(whole);
  const none = (r: R, why: readonly Text[]): R => ({
    ...r,
    icc: null,
    ifd: null,
    total: null,
    notCounted: [],
    unverifiedRules: [],
    unsupported: add(why, r.unsupported),
  });
  if (refusals.length) return none(compute(whole), refusals);
  const year = compute(yearHousehold(input, py, law));
  if (!year.icc) return none(year, []);
  // The federal tax the engine can't compute for the year isn't computed for the period either.
  const r = compute(whole, { py, year });
  const said = partYearSaid(input, py, law);
  const icc = year.icc.taxableIncome;
  const ifd = year.ifd?.taxableIncome;
  const ceiling = add(r.ceiling ?? [], year.ceiling ?? []);
  const floor = add(r.floor ?? [], year.floor ?? []);
  return {
    ...r,
    ...(year.ifd ? {} : { ifd: null, total: null }),
    assumptions: add(said.assumptions, r.assumptions),
    unverifiedRules: add(
      add(
        r.unverifiedRules,
        year.unverifiedRules.filter((x) => !isBikeFlatNote(x)),
      ),
      said.unverified,
    ),
    unsupported: add(r.unsupported, year.unsupported),
    // The rate, and the deductions taken in proportion, are the year's: what makes its tax "at most"
    // or "at least" makes the period's so too.
    ...(ceiling.length ? { ceiling } : {}),
    ...(floor.length ? { floor } : {}),
    complete: r.complete && year.complete,
    partYear: {
      kind: py.kind,
      from: py.from,
      to: py.to,
      days: py.days,
      ...(r.icc ? { icc: { rateTotal: rateLine(icc, py, law, 'icc') } } : {}),
      ...(r.ifd && ifd ? { ifd: { rateTotal: rateLine(ifd, py, law, 'ifd') } } : {}),
    },
  };
}

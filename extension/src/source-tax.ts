// Tax at source (impôt à la source) as facts, never asked: who is taxed at source (derived by the
// questionnaire from the permit and the income, data/ch/2026/questions.yaml), the barème the
// employer takes it at (derived from the household; a barème read from a payslip wins), and the tax
// withheld for the year, from the documents first (salary certificate box 12, the benefits
// attestation), else estimated from the official tables and flagged, else what Taxpresso still
// needs, in plain words. Each canton's rules come from ./source-tax-rules.ts: Geneva's own, or the
// canton's law; a canton without either has no facts here.
//
// The same facts feed the TOU comparison (./planning.ts), get_status, list_optimizations and the
// dashboard. Everything is derived on every read, never stored.
import type { Fact, FactValue } from '@taxpresso/ledger';
import type { PayNeed } from '@taxpresso/optimizer';
import {
  type CantonTariff,
  type CantonTariffAssumption,
  type CantonTariffOpen,
  type ExtraPay,
  partYear as liability,
  type PartYear,
  type SourceTaxLaw,
  type Text,
} from '@taxpresso/rules-ch';
import type { DerivedTariff, TariffAssumption, TariffOpen } from '@taxpresso/rules-ge';
import { say, type UiLang } from './lang.js';
import {
  sourceTaxLawOf,
  type SourceTaxRules,
  sourceTaxRulesOf,
  type TableTax,
} from './source-tax-rules.js';
import type { Workspace } from './workspace.js';

type Who = 'p1' | 'p2';

/** What the documents of this year say for one person, summed over the documents. */
interface FromDocs {
  centimes: number;
  /** Some value still needs the user's OK (status "extracted"). */
  unconfirmed: boolean;
  documents: number;
}

/** The tax withheld at source for one person, and where the figure comes from. */
export interface Withheld {
  centimes: number;
  /** certificate: documents (salary certificate box 12, benefits attestation). stated: a figure
   * from an official statement. tariff: estimated with the barème on the gross salary. */
  from: 'certificate' | 'stated' | 'tariff';
  /** The barème the estimate used. */
  tariff?: string;
  /** An estimate, flagged wherever it shows. */
  estimate: boolean;
  /**
   * How the pay came isn't known, and it changes the figure (PayPattern): what settles it, and the
   * least and the most the tax can be. `centimes` is then for the same pay each month.
   */
  open?: PayNeed[];
  lowCentimes?: number;
  highCentimes?: number;
  sources: string[];
}

/** How the year's pay came, as the user said it: the months worked, a 13th salary, a bonus. */
interface PayPattern {
  months?: number;
  extra?: ExtraPay;
}

/** The two short questions on it, when they still change something (./planning.ts asks them). */
export type PayQuestion = 'months' | 'extra_pay';

/** Why the tax withheld isn't known, in the order the user can fix it. */
export type WithheldMissing =
  /** No salary certificate with box 12, and no gross salary to estimate from. */
  | 'salary'
  /** The barème can't be worked out (TariffOpen), and no payslip shows it. */
  | 'tariff'
  /** Above the official tables. */
  | 'beyond_tables'
  /** Taxpresso doesn't have the canton's tables (Ticino). */
  | 'no_table'
  /** Benefits paid by the insurance: only its attestation gives the tax (no table for barème G). */
  | 'benefits'
  /** A pension taxed at source (a partial disability pension): only its statement gives the tax. */
  | 'pension';

export interface SourceTaxPerson {
  person: Who;
  /** Taxed at source; undefined while the answers it follows from are missing. */
  atSource?: boolean;
  /** derived: the law settles it from the answers. answered: the user said, where it doesn't. */
  how: 'derived' | 'answered' | 'unknown';
  because?: Text;
  source?: string;
  incomeSources?: readonly string[];
  /** The barème worked out from the household (only for people taxed at source). */
  derivedTariff?: DerivedTariff | CantonTariff;
  /** A barème read from a payslip (plan.source_tax_tariff), which wins. */
  documentTariff?: string;
  /** The barème that counts: the payslip's, else the one worked out. */
  tariff?: string;
  /** Gross salary for the year: certificates (box 8), or the user's rough figure. */
  salaryGross?: { centimes: number; from: 'certificate' | 'stated' };
  /** Benefits not paid through the employer, from the attestations. */
  benefits?: { centimes: number; sourceTax?: number; attestations: number };
  /** Has benefits and at least one benefits attestation (through the employer or not). */
  benefitsDocumented: boolean;
  /** The gross taxed at source for the year (salary and benefits), when every part is known. */
  grossCentimes?: number;
  /** The part of it known so far. */
  grossAtLeastCentimes: number;
  /** The most it can be over a year, while how much of a part year's pay came once isn't known. */
  grossAtMostCentimes?: number;
  /** What the user said about how the pay came, and what is worth asking about it. */
  pay: PayPattern & { ask: PayQuestion[] };
  withheld?: Withheld;
  missing: WithheldMissing[];
  /** Some figure still needs the user's OK. */
  unconfirmed: boolean;
  /**
   * Not taxed at source for the year, yet tax was taken at source (box 12): a C permit, Swiss
   * citizenship or a marriage during the year makes the whole year ordinary, and that tax counts
   * towards it (ge-na-law-risp art. 10).
   */
  creditedCentimes?: number;
}

export interface SourceTax {
  taxYear: number;
  /** The law the facts rest on, in a canton other than Geneva. */
  law?: SourceTaxLaw;
  /** Where the facts are written: Geneva's documents, or the canton's and the federal ones. */
  subject?: SourceTaxRules['subject'];
  benefitsTaxedByInsurer: string;
  couple: boolean;
  people: SourceTaxPerson[];
  /** Someone in the household is taxed at source. */
  any: boolean;
  /** Someone not taxed at source had tax taken at source all the same (creditedCentimes). */
  credited: boolean;
  /** Arrived from abroad in the year: the CHF 120,000 counts the salary over a whole year. */
  partYear: boolean;
  /**
   * A year of arrival or departure whose day is known (the same for a couple): the period of tax
   * liability, the salary converted to a year for the CHF 120,000 and for the rate of the tax
   * withheld (ge-<year>-source-directives p. 51 and ch. 4.2.5 and 4.2.10).
   */
  period?: PartYear;
}

/**
 * The period of tax liability of a year of arrival or departure in Geneva, from the answers: the
 * same day for everyone in the household, or undefined (not known, or different days).
 */
function periodOf(
  answer: (key: string, owner: string) => FactValue | undefined,
  people: readonly Who[],
  taxYear: number,
): PartYear | undefined {
  const moved = answer('profile.moved', 'household');
  const kind =
    moved === 'from_abroad' ? 'arrival' : moved === 'leaving_switzerland' ? 'departure' : undefined;
  if (!kind) return undefined;
  const key = kind === 'arrival' ? 'profile.arrival_date' : 'profile.departure_date';
  const days = people.map((p) => answer(key, p));
  const day = days[0];
  if (typeof day !== 'string' || days.some((d) => d !== day)) return undefined;
  try {
    return liability(taxYear, kind, day);
  } catch {
    return undefined;
  }
}

/** Salary certificate boxes 3 to 7: pay that isn't monthly salary, never converted to a year. */
const NON_PERIODIC = [
  'salary.non_periodic',
  'salary.capital',
  'salary.participations',
  'salary.board_fees',
  'salary.other_benefits',
];

/** A value read from this year's documents, summed per person. */
function fromDocuments(
  ws: Workspace,
  key: string,
  person: Who,
  keep: (f: Fact) => boolean = () => true,
): FromDocs | undefined {
  const otherYear = new Set(
    ws
      .activeDocuments()
      .filter((d) => d.taxYear !== undefined && d.taxYear !== ws.engine.taxYear)
      .map((d) => d.id),
  );
  const facts = ws
    .countedFacts()
    .filter(
      (f) =>
        f.key === key &&
        f.person === person &&
        f.source.docId !== undefined &&
        !otherYear.has(f.source.docId) &&
        typeof f.value === 'number' &&
        keep(f),
    );
  if (!facts.length) return undefined;
  return {
    centimes: facts.reduce((sum, f) => sum + (f.value as number), 0),
    unconfirmed: facts.some((f) => f.status === 'extracted'),
    documents: new Set(facts.map((f) => f.source.docId)).size,
  };
}

/** A user's figure for the year: 0 means "cleared". */
function planMoney(ws: Workspace, key: string, person: Who): number | undefined {
  const v = ws.ledger.get(key, person)?.value;
  return typeof v === 'number' && v > 0 ? v : undefined;
}

/** What the user said about how the year's pay came (plan.months_worked, plan.extra_pay). */
function payPattern(ws: Workspace, person: Who): PayPattern {
  const months = ws.ledger.get('plan.months_worked', person)?.value;
  const extra = ws.ledger.get('plan.extra_pay', person)?.value;
  return {
    ...(typeof months === 'number' ? { months } : {}),
    ...(typeof extra === 'string' ? { extra: extra as ExtraPay } : {}),
  };
}

/**
 * What is worth asking about how the pay came, for an estimate of the tax: the months unless the
 * period of tax liability gives them, and a 13th salary or a bonus where it changes the rate.
 * Answered questions stay, so that the answer can be changed.
 */
function payQuestions(
  rules: SourceTaxRules,
  said: PayPattern,
  period: boolean,
  oneOff: number | undefined,
): PayQuestion[] {
  const part = period || (said.months !== undefined && said.months < 12);
  const extra = rules.model === 'month' || (part && oneOff === undefined);
  return [...(period ? [] : (['months'] as const)), ...(extra ? (['extra_pay'] as const) : [])];
}

type Estimate = Pick<Withheld, 'centimes' | 'open' | 'lowCentimes' | 'highCentimes' | 'sources'> & {
  tariff: string;
};

/**
 * The tax the tables take on a year's gross salary, by the canton's model. Month by month
 * (circular 45, ch. 6.2 and 6.3), a 13th salary or a bonus paid at once has the rate of a higher
 * month; over the year (ch. 7.3.4; Geneva's directives ch. 4.2.9 and 4.2.10), the pay of a few
 * months has the rate of twelve, and a bonus is added as it is. What isn't known stays open, with
 * the least and the most the tax can be.
 */
function estimateWithheld(
  rules: SourceTaxRules,
  tariff: string,
  gross: number,
  // `days`: of the tax liability, in a year of arrival or departure. `oneOff`: the pay a certificate
  // shows as paid once, which a typed salary doesn't tell.
  known: PayPattern & { days?: number; oneOff?: number },
): Estimate | { none: 'beyond_tables' | 'no_table' } {
  const { extra, oneOff } = known;
  const days = known.days ?? (known.months === undefined ? undefined : known.months * 30);
  const months = (days ?? 360) / 30;
  const open: PayNeed[] = days === undefined ? ['months'] : [];
  const failed = (t: TableTax): t is Extract<TableTax, { none: string }> => 'none' in t;
  if (rules.model === 'year') {
    const same = rules.tax(tariff, gross, days === 360 ? undefined : days);
    if (failed(same)) return { none: same.none };
    const { taxCentimes: centimes, sources } = same;
    const base = { centimes, tariff: same.tariff, sources };
    if (open.length) return { ...base, open };
    if (months >= 12 || extra === 'none' || extra === 'thirteenth') return base;
    if (oneOff !== undefined) {
      const year = Math.round(((gross - oneOff) * 360) / days!) + oneOff;
      const t = rules.taxAtRateOf(tariff, gross, year);
      return failed(t)
        ? { none: t.none }
        : { ...base, centimes: t.taxCentimes, sources: t.sources };
    }
    // All of it a bonus: the lowest rate there can be.
    const least = rules.taxAtRateOf(tariff, gross, gross);
    if (failed(least)) return { none: least.none };
    return {
      ...base,
      open: [extra === 'bonus' ? 'bonus' : 'extra_pay'],
      lowCentimes: Math.min(least.taxCentimes, centimes),
      highCentimes: centimes,
    };
  }
  // One month with what is paid at once, the others with the same pay.
  const withOnce = (thirteenth: boolean): TableTax => {
    const once = oneOff ?? 0;
    const month = (gross - once) / (thirteenth ? (months * 13) / 12 : months);
    const lump = once + (thirteenth ? (month * months) / 12 : 0);
    if (months <= 1 || lump === 0) return rules.tax(tariff, gross, days);
    const high = Math.round(month + lump);
    const a = rules.tax(tariff, gross - high, Math.round((months - 1) * 30));
    const b = rules.tax(tariff, high, 30);
    if (failed(a) || failed(b)) return failed(a) ? a : b;
    return { ...a, taxCentimes: a.taxCentimes + b.taxCentimes };
  };
  const even = withOnce(false);
  const thirteenth = withOnce(true);
  if (failed(even)) return { none: even.none };
  const settled = extra === 'thirteenth' ? thirteenth : even;
  if (failed(settled)) return { none: settled.none };
  const base = {
    centimes: settled.taxCentimes,
    tariff: settled.tariff,
    sources: settled.sources,
  };
  if (extra === undefined) open.push('extra_pay');
  if (extra === 'bonus') open.push('bonus');
  if (!open.length) return base;
  // A bonus of an unknown size, one nobody asked about included, or the months not known: nothing
  // bounds the tax from above. A certificate shows what was paid once: only a 13th salary is open.
  const bounded =
    days !== undefined &&
    !failed(thirteenth) &&
    oneOff !== undefined &&
    (extra !== 'bonus' || oneOff > 0);
  return {
    ...base,
    open,
    ...(bounded ? { highCentimes: Math.max(thirteenth.taxCentimes, base.centimes) } : {}),
  };
}

const SALARY_LIKE = ['salary', 'replacement_income', 'pension'];

/**
 * The source-tax facts of the household, or undefined in a canton whose rules Taxpresso doesn't
 * have and where no one has a salary, benefits or a pension.
 */
export function sourceTaxOf(ws: Workspace): SourceTax | undefined {
  const rules = sourceTaxRulesOf(ws);
  if (!rules) return undefined;
  const { law, subject } = rules;
  const snap = ws.snapshot();
  const people = snap.people.filter((p): p is Who => p === 'p1' || p === 'p2');
  const answer = (key: string, owner: string): FactValue | undefined =>
    snap.answers.get(`${key}|${owner}`);
  const sourcesOf = (p: Who) => {
    const v = answer('profile.income_sources', p);
    return Array.isArray(v) ? v : undefined;
  };
  if (!people.some((p) => sourcesOf(p)?.some((s) => SALARY_LIKE.includes(s)))) return undefined;
  const taxYear = ws.engine.taxYear;
  const couple = people.length > 1;
  const children = answer('profile.children_count', 'household');
  const custody = answer('profile.children_custody', 'household');
  const together = answer('profile.lives_with_other_parent', 'household');
  const more = answer('profile.parent_earns_more', 'household');
  const churchOf = (p: Who) => {
    const v = law?.church.kind === 'answer' ? answer(law.church.key, p) : undefined;
    return v === undefined ? undefined : String(v);
  };

  const base = people.map((person) => {
    const id = `taxed_at_source:${person}`;
    const derived = snap.derived.find((s) => s.id === id)?.derived;
    const value = answer('profile.taxed_at_source', person);
    const sources = sourcesOf(person);
    // No salary, benefits or pension: nothing is taxed at source (LISP art. 2 al. 2), whatever
    // the permit; the spouse of someone taxed at source still counts for the barème and TOU.
    const nothing = sources !== undefined && !sources.some((s) => SALARY_LIKE.includes(s));
    return {
      person,
      ...(typeof value === 'boolean' ? { atSource: value } : nothing ? { atSource: false } : {}),
      how:
        derived || nothing
          ? ('derived' as const)
          : typeof value === 'boolean'
            ? ('answered' as const)
            : ('unknown' as const),
      ...(derived ? { because: derived.because, source: derived.source } : {}),
      ...(nothing && !derived ? { source: subject?.benefits } : {}),
      ...(sources ? { incomeSources: sources } : {}),
    };
  });
  const tariffs = rules.tariffs({
    couple,
    ...(typeof children === 'number' ? { children } : {}),
    ...(custody === 'with_household' || custody === 'shared' || custody === 'elsewhere'
      ? { custody }
      : {}),
    ...(typeof together === 'boolean' ? { livesWithOtherParent: together } : {}),
    ...(typeof more === 'boolean' ? { earnsMore: more } : {}),
    people: base.map((p) => {
      const church = churchOf(p.person);
      return {
        person: p.person,
        atSource: p.atSource === true,
        ...(p.incomeSources ? { incomeSources: p.incomeSources } : {}),
        ...(church !== undefined ? { church } : {}),
      };
    }),
  });
  // Arrived from abroad or leaving: the CHF 120,000 counts a year's salary (decided below once
  // the day is known).
  const partYear = ['from_abroad', 'leaving_switzerland'].includes(
    String(answer('profile.moved', 'household')),
  );
  const period = periodOf(answer, people, taxYear);

  const out: SourceTaxPerson[] = base.map((p) => {
    const sources = p.incomeSources ?? [];
    const derivedTariff = tariffs.find((t) => t.person === p.person);
    const documentTariff = ws.ledger.get('plan.source_tax_tariff', p.person)?.value;
    const docTariff = typeof documentTariff === 'string' ? documentTariff : undefined;
    const tariff = docTariff ?? derivedTariff?.code;
    const certGross = fromDocuments(ws, 'salary.gross', p.person);
    const statedGross = planMoney(ws, 'plan.gross_salary', p.person);
    const salaryGross = certGross
      ? { centimes: certGross.centimes, from: 'certificate' as const }
      : statedGross !== undefined
        ? { centimes: statedGross, from: 'stated' as const }
        : undefined;
    // Benefits paid through the employer are in the salary already (and its box 12).
    const viaEmployer = new Set(
      ws
        .countedFacts()
        .filter(
          (f) =>
            f.key === 'replacement.paid_to_employer' &&
            f.person === p.person &&
            f.value === true &&
            f.instance !== undefined,
        )
        .map((f) => f.instance),
    );
    const direct = (f: Fact) => !viaEmployer.has(f.instance);
    const anyBenefits = fromDocuments(ws, 'replacement.amount', p.person);
    const benefitAmount = fromDocuments(ws, 'replacement.amount', p.person, direct);
    const benefitTax = fromDocuments(ws, 'replacement.source_tax', p.person, direct);
    const hasSalary = sources.includes('salary');
    const hasBenefits = sources.includes('replacement_income');
    const hasPension = sources.includes('pension');
    const certTax = fromDocuments(ws, 'salary.source_tax', p.person);
    const unconfirmed = Boolean(
      certGross?.unconfirmed ||
      certTax?.unconfirmed ||
      benefitAmount?.unconfirmed ||
      benefitTax?.unconfirmed,
    );

    // The gross taxed at source: salary and the benefits paid by the insurance itself.
    const salaryKnown = !hasSalary || salaryGross !== undefined;
    // Benefits documented only as paid through the employer are in the salary already.
    const benefitsKnown = !hasBenefits || anyBenefits !== undefined;
    const atLeast = (salaryGross?.centimes ?? 0) + (benefitAmount?.centimes ?? 0);
    // A year of arrival or departure with its day: the CHF 120,000 counts the periodic salary
    // converted to a year, x 360 / days, without the non-periodic pay (bonus, gratification,
    // primes): ge-<year>-source-directives p. 51 (2025: p. 50), ch. 8.2.1; 30 days a month, p. 21
    // (2025: p. 20), ch. 4.2.9. Whether that pay is then added unconverted, the directives don't
    // say: decided only when both readings agree. The federal circular 45 says it is, for the other
    // cantons (ch. 11.2, p. 64). Benefits: not spelled out, so not decided.
    // A salary the user typed doesn't tell what came once: with a bonus, or before they say, it is
    // between all of it paid once and none.
    const oneOff =
      salaryGross?.from === 'certificate'
        ? NON_PERIODIC.reduce((sum, k) => sum + (fromDocuments(ws, k, p.person)?.centimes ?? 0), 0)
        : undefined;
    const said = payPattern(ws, p.person);
    const regular = said.extra === 'none' || said.extra === 'thirteenth';
    const yearOf = (c: number) => Math.round((c * 360) / period!.days);
    const converted =
      period && !hasBenefits && salaryGross
        ? oneOff !== undefined
          ? {
              without:
                yearOf(salaryGross.centimes - oneOff) + (rules.oneOffAddedAsPaid ? oneOff : 0),
              with: yearOf(salaryGross.centimes - oneOff) + oneOff,
            }
          : {
              without: regular
                ? yearOf(salaryGross.centimes)
                : rules.oneOffAddedAsPaid
                  ? salaryGross.centimes
                  : 0,
              with: yearOf(salaryGross.centimes),
            }
        : undefined;
    const limit = rules.grossLimitCentimes;
    const person: SourceTaxPerson = {
      ...p,
      ...(derivedTariff ? { derivedTariff } : {}),
      ...(docTariff ? { documentTariff: docTariff } : {}),
      ...(tariff ? { tariff } : {}),
      ...(salaryGross ? { salaryGross } : {}),
      ...(benefitAmount
        ? {
            benefits: {
              centimes: benefitAmount.centimes,
              ...(benefitTax ? { sourceTax: benefitTax.centimes } : {}),
              attestations: benefitAmount.documents,
            },
          }
        : {}),
      benefitsDocumented: hasBenefits && anyBenefits !== undefined,
      ...(salaryKnown && benefitsKnown && !partYear && !period ? { grossCentimes: atLeast } : {}),
      ...(converted && (converted.with < limit || converted.with === converted.without)
        ? { grossCentimes: converted.with }
        : {}),
      grossAtLeastCentimes: converted ? converted.without : atLeast,
      ...(converted ? { grossAtMostCentimes: converted.with } : {}),
      pay: { ...said, ask: [] },
      missing: [],
      unconfirmed,
    };
    if (p.atSource !== true) {
      if (p.atSource === false && certTax && certTax.centimes > 0) {
        person.creditedCentimes = certTax.centimes;
      }
      return person;
    }

    // The tax withheld: documents first, then a figure from an official statement, then the
    // official tables on the gross salary (an estimate). Benefits paid by the insurance have no
    // table (barème G): only their attestation gives that tax.
    const benefitsTax = !hasBenefits
      ? 0
      : !anyBenefits
        ? undefined
        : !benefitAmount
          ? 0 // every attestation says the employer paid them: in the salary and its box 12
          : benefitTax && benefitTax.documents >= benefitAmount.documents
            ? benefitTax.centimes
            : undefined;
    const docSources = ['std-lohnausweis-wegleitung-2026-fr p. 15 (Cm 48)'];
    if (hasBenefits) docSources.push(rules.benefitsTaxedByInsurer);
    const stated = planMoney(ws, 'plan.source_tax_withheld', p.person);
    // Whether a part year's pay reaches the limit can turn on what came once.
    const grossOpen =
      converted !== undefined && converted.without < limit && converted.with >= limit;
    if (oneOff === undefined && period && (grossOpen || (regular && converted!.with >= limit))) {
      person.pay.ask.push('extra_pay');
    }
    if ((!hasSalary || certTax) && benefitsTax !== undefined && !hasPension) {
      person.withheld = {
        centimes: (certTax?.centimes ?? 0) + benefitsTax,
        from: 'certificate',
        estimate: false,
        sources: docSources,
      };
      return person;
    }
    if (stated !== undefined) {
      person.withheld = { centimes: stated, from: 'stated', estimate: false, sources: [] };
      return person;
    }
    let salaryPart: number | undefined = certTax?.centimes ?? (hasSalary ? undefined : 0);
    let estimated: Estimate | undefined;
    if (salaryPart === undefined) {
      if (!salaryGross) person.missing.push('salary');
      else if (!tariff) person.missing.push('tariff');
      else {
        const t = estimateWithheld(rules, tariff, salaryGross.centimes, {
          ...said,
          ...(period ? { days: period.days } : {}),
          ...(oneOff !== undefined ? { oneOff } : {}),
        });
        if ('none' in t) person.missing.push(t.none);
        else {
          salaryPart = t.centimes;
          estimated = t;
        }
      }
    }
    if (benefitsTax === undefined) person.missing.push('benefits');
    // A pension taxed at source has no table here and no box: its statement gives the tax.
    if (hasPension) person.missing.push('pension');
    if (salaryPart !== undefined && benefitsTax !== undefined && !hasPension) {
      person.withheld = {
        centimes: salaryPart + benefitsTax,
        from: estimated ? 'tariff' : 'certificate',
        ...(estimated ? { tariff: estimated.tariff } : {}),
        estimate: estimated !== undefined,
        ...(estimated?.open ? { open: estimated.open } : {}),
        ...(estimated?.lowCentimes !== undefined
          ? { lowCentimes: estimated.lowCentimes + benefitsTax }
          : {}),
        ...(estimated?.highCentimes !== undefined
          ? { highCentimes: estimated.highCentimes + benefitsTax }
          : {}),
        sources: estimated ? estimated.sources : docSources,
      };
    }
    if (estimated) person.pay.ask = payQuestions(rules, said, period !== undefined, oneOff);
    return person;
  });
  return {
    taxYear,
    ...(law ? { law } : {}),
    ...(subject ? { subject } : {}),
    benefitsTaxedByInsurer: rules.benefitsTaxedByInsurer,
    couple,
    people: out,
    any: out.some((p) => p.atSource === true),
    credited: out.some((p) => p.creditedCentimes !== undefined),
    partYear: partYear || period !== undefined,
    ...(period ? { period } : {}),
  };
}

/** They were taxed ordinarily while married (or with a C permit), and are at source again since. */
export function backToSource(ws: Workspace): 'yes' | 'no' | 'unknown' | undefined {
  const { answers, slots } = ws.snapshot();
  const said = answers.get('profile.back_to_source|household');
  if (typeof said === 'boolean') return said ? 'yes' : 'no';
  return slots.some((s) => s.question.key === 'profile.back_to_source') ? 'unknown' : undefined;
}

/**
 * Someone is taxed at source in a canton that publishes no amount from which other income, a home's
 * rental value included, makes the ordinary assessment compulsory, and nothing else makes it so:
 * whether a home owner's return is due is for the tax office to say. Read before any tax is
 * computed, so from the answers and the pay only (the comparison itself is in ./planning.ts).
 */
export function homeAtSourceOpen(ws: Workspace): boolean {
  if (sourceTaxLawOf(ws)?.otherIncome.kind !== 'not_published') return false;
  const st = sourceTaxOf(ws);
  if (!st?.any || backToSource(ws) === 'yes') return false;
  const { answers } = ws.snapshot();
  return !st.people.some(
    (p) =>
      p.atSource === true &&
      (answers.get(`profile.tou|${p.person}`) === 'already' ||
        p.grossAtLeastCentimes >= st.law!.gross.value),
  );
}

// ---- Words -----------------------------------------------------------------------------------

const T = (en: string, fr: string, de: string, it: string): Text => ({ en, fr, de, it });

const WHO_IS: Record<Who, { yes: Text; no: Text; open: Text }> = {
  p1: {
    yes: T(
      'You are taxed at source',
      'Vous êtes imposé à la source',
      'Du wirst an der Quelle besteuert',
      'Paghi l’imposta alla fonte',
    ),
    no: T(
      'You are not taxed at source',
      'Vous n’êtes pas imposé à la source',
      'Du wirst nicht an der Quelle besteuert',
      'Non paghi l’imposta alla fonte',
    ),
    open: T(
      'Whether you are taxed at source isn’t known yet',
      'On ne sait pas encore si vous êtes imposé à la source',
      'Ob du an der Quelle besteuert wirst, ist noch offen',
      'Non si sa ancora se paghi l’imposta alla fonte',
    ),
  },
  p2: {
    yes: T(
      'Your spouse or partner is taxed at source',
      'Votre conjoint ou partenaire est imposé à la source',
      'Dein Partner oder deine Partnerin wird an der Quelle besteuert',
      'Il tuo coniuge o partner paga l’imposta alla fonte',
    ),
    no: T(
      'Your spouse or partner is not taxed at source',
      'Votre conjoint ou partenaire n’est pas imposé à la source',
      'Dein Partner oder deine Partnerin wird nicht an der Quelle besteuert',
      'Il tuo coniuge o partner non paga l’imposta alla fonte',
    ),
    open: T(
      'Whether your spouse or partner is taxed at source isn’t known yet',
      'On ne sait pas encore si votre conjoint ou partenaire est imposé à la source',
      'Ob dein Partner oder deine Partnerin an der Quelle besteuert wird, ist noch offen',
      'Non si sa ancora se il tuo coniuge o partner paga l’imposta alla fonte',
    ),
  },
};

const ANSWERED = T(
  'That is what you said.',
  'C’est votre réponse.',
  'Das hast du so angegeben.',
  'È quanto hai indicato.',
);
const NO_SALARY = T(
  'There is no salary or benefits to tax at source.',
  'Il n’y a ni salaire ni indemnités à imposer à la source.',
  'Es gibt keinen Lohn und keine Taggelder, die an der Quelle besteuert würden.',
  'Non ci sono né salario né indennità da tassare alla fonte.',
);

const WHY: Record<string, Text> = {
  single: T(
    'single, no child in the household',
    'personne seule, sans enfant dans le ménage',
    'alleinstehend, ohne Kind im Haushalt',
    'persona sola, senza figli nell’economia domestica',
  ),
  shared_custody: T(
    'single, the children in alternating custody',
    'personne seule, enfants en garde alternée',
    'alleinstehend, Kinder in alternierender Obhut',
    'persona sola, figli in custodia alternata',
  ),
  cohabiting_parents: T(
    'living with the children’s other parent, unmarried',
    'en couple avec l’autre parent des enfants, sans être mariés',
    'unverheiratet mit dem anderen Elternteil der Kinder zusammenlebend',
    'in coppia con l’altro genitore dei figli, senza essere sposati',
  ),
  single_parent: T(
    'single parent, the children living with you',
    'famille monoparentale, les enfants vivant avec vous',
    'alleinerziehend, die Kinder leben bei dir',
    'famiglia monoparentale, i figli vivono con te',
  ),
  spouse_no_income: T(
    'married, your spouse without income',
    'marié, votre conjoint sans revenu',
    'verheiratet, dein Partner oder deine Partnerin ohne Einkommen',
    'sposato, il tuo coniuge senza reddito',
  ),
  spouse_income: T(
    'married, both of you with income (salary or benefits)',
    'marié, vous avez tous deux un revenu (salaire ou indemnités)',
    'verheiratet, ihr habt beide ein Einkommen (Lohn oder Taggelder)',
    'sposati, avete entrambi un reddito (salario o indennità)',
  ),
};

const OPEN: Record<TariffOpen | CantonTariffOpen, Text> = {
  answers_missing: T(
    'Taxpresso needs your answers about your income, your children and your household first',
    'Taxpresso a d’abord besoin de vos réponses sur vos revenus, vos enfants et votre ménage',
    'Taxpresso braucht zuerst deine Antworten zu Einkommen, Kindern und Haushalt',
    'Taxpresso ha prima bisogno delle tue risposte su redditi, figli ed economia domestica',
  ),
  spouse_pension: T(
    'your spouse’s only income is a pension: a partial disability pension counts as income for the barème, an old-age pension doesn’t',
    'le seul revenu de votre conjoint est une rente : une rente AI partielle compte comme revenu pour le barème, une rente AVS non',
    'das einzige Einkommen deines Partners oder deiner Partnerin ist eine Rente: Eine IV-Teilrente zählt für den Tarif als Einkommen, eine AHV-Rente nicht',
    'l’unico reddito del tuo coniuge è una rendita: una rendita AI parziale conta come reddito per la tariffa, una rendita AVS no',
  ),
  couple_shared_custody: T(
    'the directives give no barème for a couple whose children live in alternating custody',
    'les directives ne donnent pas de barème pour un couple dont les enfants sont en garde alternée',
    'die Weisungen nennen keinen Tarif für ein Paar, dessen Kinder in alternierender Obhut leben',
    'le direttive non danno una tariffa per una coppia con figli in custodia alternata',
  ),
  church_missing: T(
    'the tariff depends on whether you pay church tax: Taxpresso needs your answer about your church first',
    'le barème dépend de l’impôt ecclésiastique : Taxpresso a d’abord besoin de votre réponse sur votre Église',
    'der Tarif hängt davon ab, ob du Kirchensteuer zahlst: Taxpresso braucht zuerst deine Antwort zur Konfession',
    'la tariffa dipende dall’imposta di culto: Taxpresso ha prima bisogno della tua risposta sulla tua Chiesa',
  ),
  church_couple: T(
    'only one of you belongs to a church that takes church tax, and the canton’s documents don’t say which tariff applies then',
    'un seul de vous deux appartient à une Église qui prélève l’impôt ecclésiastique, et les documents du canton ne disent pas quel barème s’applique alors',
    'nur eine Person von euch gehört einer Kirche an, die Kirchensteuer erhebt, und die Unterlagen des Kantons sagen nicht, welcher Tarif dann gilt',
    'solo uno di voi due appartiene a una Chiesa che preleva l’imposta di culto, e i documenti del Cantone non dicono quale tariffa si applica in quel caso',
  ),
  shared_custody: T(
    'the federal rules give no tariff for children in alternating custody',
    'les règles fédérales ne donnent pas de barème pour des enfants en garde alternée',
    'die Regeln des Bundes nennen keinen Tarif für Kinder in alternierender Obhut',
    'le regole federali non danno una tariffa per figli in custodia alternata',
  ),
  too_many_children: T(
    'Taxpresso has the official tables up to 6 children',
    'Taxpresso a les barèmes officiels jusqu’à 6 enfants',
    'Taxpresso hat die offiziellen Tarife bis 6 Kinder',
    'Taxpresso ha le tariffe ufficiali fino a 6 figli',
  ),
};

const ASSUME: Record<TariffAssumption | CantonTariffAssumption, Text> = {
  children_under_25: T(
    'it counts each child as under 25 and supported by you; a child of 25 or more who studies counts only through a correction or TOU',
    'chaque enfant y compte comme ayant moins de 25 ans et à votre charge ; un enfant de 25 ans ou plus en formation ne compte que par une rectification ou une TOU',
    'jedes Kind zählt darin als unter 25 und von dir unterhalten; ein Kind ab 25 in Ausbildung zählt nur über eine Berichtigung oder die TOU',
    'ogni figlio vi conta come minore di 25 anni e a tuo carico; un figlio di 25 anni o più in formazione conta solo con una rettifica o la TOU',
  ),
  five_children_most: T(
    'the barème counts 5 children at most',
    'le barème compte 5 enfants au plus',
    'der Tarif zählt höchstens 5 Kinder',
    'la tariffa conta al massimo 5 figli',
  ),
  children_supported: T(
    'it counts each child as a minor or in a first training, and supported mainly by you',
    'chaque enfant y compte comme mineur ou en première formation, et à votre charge pour l’essentiel',
    'jedes Kind zählt darin als minderjährig oder in Erstausbildung und hauptsächlich von dir unterhalten',
    'ogni figlio vi conta come minorenne o in prima formazione, e in gran parte a tuo carico',
  ),
};

// The other cantons' own: the circular's cases (packages/rules-ch, source-tax/tariff.ts).
WHY.parent_earns_more = T(
  'living with the children’s other parent, unmarried, and you earn more',
  'en couple avec l’autre parent des enfants, sans être mariés, et c’est vous qui gagnez le plus',
  'unverheiratet mit dem anderen Elternteil der Kinder zusammenlebend, und du verdienst mehr',
  'in coppia con l’altro genitore dei figli, senza essere sposati, e guadagni di più tu',
);
WHY.other_parent_earns_more = T(
  'living with the children’s other parent, unmarried, who earns more and has the children in their tariff',
  'en couple avec l’autre parent des enfants, sans être mariés, qui gagne plus que vous et a les enfants dans son barème',
  'unverheiratet mit dem anderen Elternteil der Kinder zusammenlebend, der mehr verdient und die Kinder in seinem Tarif hat',
  'in coppia con l’altro genitore dei figli, senza essere sposati, che guadagna di più e ha i figli nella sua tariffa',
);
WHY.shared_custody = T(
  'your children live with you half the time (shared custody): the canton takes the tariff without children',
  'vos enfants vivent chez vous la moitié du temps (garde alternée) : le canton applique le barème sans enfant',
  'deine Kinder leben die Hälfte der Zeit bei dir (alternierende Obhut): Der Kanton nimmt den Tarif ohne Kinder',
  'i tuoi figli vivono con te metà del tempo (custodia alternata): il Cantone applica la tariffa senza figli',
);
const CHURCH: Record<'Y' | 'N', Text> = {
  Y: T('with church tax', 'avec impôt ecclésiastique', 'mit Kirchensteuer', 'con imposta di culto'),
  N: T(
    'without church tax',
    'sans impôt ecclésiastique',
    'ohne Kirchensteuer',
    'senza imposta di culto',
  ),
};

const CHURCH_IN_ALL = T(
  'church tax is in this canton’s tariffs for everyone',
  'l’impôt ecclésiastique est compris pour tous dans les barèmes de ce canton',
  'die Kirchensteuer ist in den Tarifen dieses Kantons für alle enthalten',
  'l’imposta di culto è compresa per tutti nelle tariffe di questo Cantone',
);

const MISSING: Record<WithheldMissing, Text> = {
  salary: T(
    'your salary certificate shows it (box 12); without it, your gross salary for the year lets Taxpresso estimate it',
    'votre certificat de salaire l’indique (chiffre 12) ; sans lui, votre salaire brut de l’année permet à Taxpresso de l’estimer',
    'dein Lohnausweis zeigt sie (Ziffer 12); ohne ihn kann Taxpresso sie aus deinem Bruttolohn des Jahres schätzen',
    'il tuo certificato di salario la indica (cifra 12); senza, Taxpresso la stima dal tuo salario lordo dell’anno',
  ),
  tariff: T(
    'your salary certificate shows it (box 12); Taxpresso can’t estimate it without the barème, which a payslip shows',
    'votre certificat de salaire l’indique (chiffre 12) ; sans le barème, qui figure sur une fiche de salaire, Taxpresso ne peut pas l’estimer',
    'dein Lohnausweis zeigt sie (Ziffer 12); ohne den Tarif, der auf einer Lohnabrechnung steht, kann Taxpresso sie nicht schätzen',
    'il tuo certificato di salario la indica (cifra 12); senza la tariffa, che figura su una busta paga, Taxpresso non può stimarla',
  ),
  beyond_tables: T(
    'your salary certificate shows it (box 12); the official tables stop below your salary',
    'votre certificat de salaire l’indique (chiffre 12) ; les barèmes officiels s’arrêtent en dessous de votre salaire',
    'dein Lohnausweis zeigt sie (Ziffer 12); die offiziellen Tarife enden unter deinem Lohn',
    'il tuo certificato di salario la indica (cifra 12); le tariffe ufficiali si fermano sotto il tuo salario',
  ),
  no_table: T(
    'your salary certificate shows it (box 12); Taxpresso has no tariff table for this canton yet, so it can’t estimate it',
    'votre certificat de salaire l’indique (chiffre 12) ; Taxpresso n’a pas encore le barème chiffré de ce canton et ne peut donc pas l’estimer',
    'dein Lohnausweis zeigt sie (Ziffer 12); Taxpresso hat für diesen Kanton noch keine Tariftabelle und kann sie darum nicht schätzen',
    'il tuo certificato di salario la indica (cifra 12); Taxpresso non ha ancora la tabella delle aliquote di questo Cantone e quindi non può stimarla',
  ),
  pension: T(
    'the statement of the pension fund or the AI shows the tax taken at source from your pension',
    'l’attestation de la caisse de pension ou de l’AI indique l’impôt retenu à la source sur votre rente',
    'die Bescheinigung der Pensionskasse oder der IV zeigt die von deiner Rente abgezogene Quellensteuer',
    'l’attestazione della cassa pensione o dell’AI indica l’imposta trattenuta alla fonte sulla tua rendita',
  ),
  benefits: T(
    'the attestation of the fund that paid your benefits (unemployment, sickness, accident, maternity) shows the tax it took at source',
    'l’attestation de la caisse qui vous a versé les indemnités (chômage, maladie, accident, maternité) indique l’impôt retenu à la source',
    'die Bescheinigung der Kasse, die dir die Taggelder bezahlt hat (Arbeitslosigkeit, Krankheit, Unfall, Mutterschaft), zeigt die abgezogene Quellensteuer',
    'l’attestazione della cassa che ti ha versato le indennità (disoccupazione, malattia, infortunio, maternità) indica l’imposta trattenuta alla fonte',
  ),
};

const FROM: Record<Withheld['from'], Text> = {
  certificate: T(
    'from your documents',
    'selon vos documents',
    'aus deinen Unterlagen',
    'dai tuoi documenti',
  ),
  stated: T(
    'from your statement',
    'selon votre attestation',
    'aus deiner Bescheinigung',
    'dalla tua attestazione',
  ),
  tariff: T(
    'estimated with barème {tariff} on the gross salary',
    'estimé avec le barème {tariff} sur le salaire brut',
    'geschätzt mit Tarif {tariff} auf dem Bruttolohn',
    'stimata con la tariffa {tariff} sul salario lordo',
  ),
};

/** How the pay came, as the estimate takes it: said until the user says it, or where it was said. */
const AS_IF = {
  sameEachMonth: T(
    ', as if it were the same each month',
    ', comme s’il était le même chaque mois',
    ', wie wenn er jeden Monat gleich wäre',
    ', come se fosse uguale ogni mese',
  ),
  allYear: T(
    ', as if it were for a whole year of work',
    ', comme pour une année entière de travail',
    ', wie für ein ganzes Jahr Arbeit',
    ', come per un anno intero di lavoro',
  ),
  sameAllYear: T(
    ', as if it were the same each month all year',
    ', comme s’il était le même chaque mois, toute l’année',
    ', wie wenn er das ganze Jahr jeden Monat gleich wäre',
    ', come se fosse uguale ogni mese, tutto l’anno',
  ),
  thirteenth: T(
    ', with a 13th salary paid at once',
    ', avec un 13e salaire versé en une fois',
    ', mit einem 13. Monatslohn, der auf einmal bezahlt wird',
    ', con una tredicesima versata in una volta',
  ),
};

/**
 * A text in the reader's language. Outside Geneva the English texts say "tariff" where Geneva's say
 * "barème", the word its payslips use.
 */
const wordsOf =
  (st: SourceTax) =>
  (t: Text, lang: UiLang): string => {
    const s = say(t, lang);
    return st.law && lang === 'en'
      ? s.replace(/barème/g, 'tariff').replace(/Barème/g, 'Tariff')
      : s;
  };

/** Why a derived tariff is what it is: the case, the church letter where there are two, what it assumes. */
function tariffWhy(st: SourceTax, t: DerivedTariff | CantonTariff, lang: UiLang): string {
  const words = wordsOf(st);
  const church = st.law?.church.kind;
  const letter = church === 'answer' && t.code ? t.code[2] : undefined;
  return [
    words(WHY[t.why!]!, lang),
    ...(letter === 'Y' || letter === 'N' ? [words(CHURCH[letter], lang)] : []),
    ...(church === 'included' ? [words(CHURCH_IN_ALL, lang)] : []),
    ...t.assumptions.map((a) => words(ASSUME[a], lang)),
  ].join(sep(lang));
}

/** Where the tax withheld comes from, in words. */
function withheldWhy(st: SourceTax, held: Withheld, pay: PayPattern, lang: UiLang): string {
  const from = wordsOf(st)(FROM[held.from], lang).replace('{tariff}', held.tariff ?? '');
  if (held.from !== 'tariff') return from;
  const monthly = st.law?.model.value === 'month';
  const as = held.open?.includes('months')
    ? monthly
      ? AS_IF.sameAllYear
      : AS_IF.allYear
    : monthly
      ? pay.extra === 'thirteenth'
        ? AS_IF.thirteenth
        : AS_IF.sameEachMonth
      : undefined;
  return `${from}${as ? say(as, lang) : ''}`;
}

const chf = (centimes: number, lang: UiLang) =>
  `CHF ${new Intl.NumberFormat({ en: 'en-US', fr: 'fr-CH', de: 'de-CH', it: 'it-CH' }[lang], {
    maximumFractionDigits: 0,
  }).format(Math.round(centimes / 100))}`;
const colon = (lang: UiLang) => (lang === 'fr' ? ' : ' : ': ');

/** One fact in plain words, with where it comes from; an estimate is flagged. */
export interface SourceTaxLine {
  person?: Who;
  text: string;
  source?: string;
  estimate?: true;
}

/** Words used in the lines below, by language. */
const W = {
  bareme: T('Barème', 'Barème', 'Tarif', 'Tariffa'),
  fromPayslip: T(
    'from a payslip',
    'selon une fiche de salaire',
    'laut einer Lohnabrechnung',
    'secondo una busta paga',
  ),
  wins: T(
    'it wins over the one Taxpresso works out,',
    'il l’emporte sur celui que Taxpresso déduit,',
    'er geht dem von Taxpresso abgeleiteten vor,',
    'prevale su quella che Taxpresso deduce,',
  ),
  cantWork: T(
    'Taxpresso can’t work out the barème',
    'Taxpresso ne peut pas déduire le barème',
    'Taxpresso kann den Tarif nicht ableiten',
    'Taxpresso non può dedurre la tariffa',
  ),
  payslipShows: T(
    'A payslip shows it.',
    'Une fiche de salaire l’indique.',
    'Eine Lohnabrechnung zeigt ihn.',
    'Una busta paga la indica.',
  ),
  taken: T(
    'Tax taken at source for {year}',
    'Impôt retenu à la source pour {year}',
    'An der Quelle abgezogene Steuer {year}',
    'Imposta trattenuta alla fonte per il {year}',
  ),
  about: T('about', 'environ', 'etwa', 'circa'),
  credited: T(
    'Tax taken at source in {year} all the same, salary certificate box 12',
    'Impôt retenu à la source en {year} tout de même, certificat de salaire chiffre 12',
    'Trotzdem {year} an der Quelle abgezogene Steuer, Lohnausweis Ziffer 12',
    'Imposta trattenuta comunque alla fonte nel {year}, certificato di salario cifra 12',
  ),
  creditedWhy: T(
    'The whole year is taxed ordinarily (a C permit, Swiss citizenship or a marriage during the year, for example), and this tax counts towards it.',
    'Toute l’année est taxée de façon ordinaire (un permis C, la nationalité suisse ou un mariage en cours d’année, par exemple), et cet impôt est imputé.',
    'Das ganze Jahr wird ordentlich veranlagt (zum Beispiel wegen eines Ausweises C, des Schweizer Bürgerrechts oder einer Heirat im Lauf des Jahres), und diese Steuer wird angerechnet.',
    'Tutto l’anno è tassato in via ordinaria (per esempio con un permesso C, la cittadinanza svizzera o un matrimonio durante l’anno), e questa imposta viene computata.',
  ),
  notKnown: T('not known yet.', 'pas encore connu.', 'noch nicht bekannt.', 'non ancora nota.'),
};

const sep = (lang: UiLang) => (lang === 'fr' ? ' ; ' : '; ');
const capital = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** The facts in plain words, in the page's language (and English for Claude). */
export function sourceTaxLines(st: SourceTax, lang: UiLang): SourceTaxLine[] {
  const lines: SourceTaxLine[] = [];
  const w = (t: Text) => wordsOf(st)(t, lang);
  const subject = st.subject;
  for (const p of st.people) {
    const who = WHO_IS[p.person];
    if (p.atSource === undefined) {
      if (p.incomeSources?.some((s) => SALARY_LIKE.includes(s))) {
        lines.push({ person: p.person, text: `${w(who.open)}.` });
      }
      continue;
    }
    const why = p.because ? w(p.because) : p.how === 'answered' ? w(ANSWERED) : w(NO_SALARY);
    const reason = p.source ?? (p.atSource ? subject?.who : undefined);
    lines.push({
      person: p.person,
      text: `${w(p.atSource ? who.yes : who.no)}. ${why}`,
      ...(reason ? { source: reason } : {}),
    });
    if (!p.atSource) {
      if (p.creditedCentimes !== undefined) {
        lines.push({
          person: p.person,
          text: `${w(W.credited).replace('{year}', String(st.taxYear))}${colon(lang)}${chf(p.creditedCentimes, lang)}. ${w(W.creditedWhy)}`,
          ...(subject ? { source: subject.toOrdinary } : {}),
        });
      }
      continue;
    }
    const t = p.derivedTariff;
    if (p.documentTariff) {
      const differs = t?.code !== undefined && t.code !== p.documentTariff;
      lines.push({
        person: p.person,
        text: `${w(W.bareme)} ${p.documentTariff}, ${w(W.fromPayslip)}${differs ? `${sep(lang)}${w(W.wins)} ${t.code}` : ''}.`,
        ...(t?.sources.length ? { source: t.sources.join('; ') } : {}),
      });
    } else if (t?.code && t.why) {
      lines.push({
        person: p.person,
        text: `${w(W.bareme)} ${t.code}${colon(lang)}${tariffWhy(st, t, lang)}.`,
        source: t.sources.join('; '),
      });
    } else if (t?.open) {
      lines.push({
        person: p.person,
        text: `${w(W.cantWork)}${colon(lang)}${w(OPEN[t.open])}. ${w(W.payslipShows)}`,
        ...(t.sources.length ? { source: t.sources.join('; ') } : {}),
      });
    }
    const taken = w(W.taken).replace('{year}', String(st.taxYear));
    const held = p.withheld;
    if (held) {
      const from = withheldWhy(st, held, p.pay, lang);
      lines.push({
        person: p.person,
        text: `${taken}${colon(lang)}${held.estimate ? `${w(W.about)} ` : ''}${chf(held.centimes, lang)}, ${from}.`,
        ...(held.sources.length ? { source: held.sources.join('; ') } : {}),
        ...(held.estimate ? { estimate: true as const } : {}),
      });
    } else if (p.missing.length) {
      lines.push({
        person: p.person,
        text: `${taken}${colon(lang)}${w(W.notKnown)} ${capital(p.missing.map((m) => w(MISSING[m])).join(sep(lang)))}.`,
        ...(p.missing.includes('benefits') ? { source: st.benefitsTaxedByInsurer } : {}),
      });
    }
  }
  return lines;
}

// ---- "About you": the same facts, short (docs/design/simple.md) -----------------------------

/**
 * A fact of "About you" about tax at source: one short sentence, why in a few more words (behind
 * "Why?" on the dashboard), and where it comes from. `who` is `both` when it is the same for both
 * of a couple: who is taxed at source and the barème are said once; the tax withheld is each
 * person's own, from their own documents.
 */
export interface SourceTaxFact {
  who: Who | 'both';
  text: Required<Text>;
  why?: Required<Text>;
  source?: string;
  estimate?: true;
}

const LANGS: readonly UiLang[] = ['en', 'fr', 'de', 'it'];
const inEach = (f: (lang: UiLang) => string): Required<Text> =>
  Object.fromEntries(LANGS.map((l) => [l, f(l)])) as Required<Text>;

/** Who is taxed at source, said once for both of a couple. */
const BOTH: Record<'yes' | 'no' | 'open', Text> = {
  yes: T(
    'You’re both taxed at source',
    'Vous êtes tous les deux imposés à la source',
    'Ihr werdet beide an der Quelle besteuert',
    'Pagate entrambi l’imposta alla fonte',
  ),
  no: T(
    'Neither of you is taxed at source',
    'Aucun de vous deux n’est imposé à la source',
    'Ihr werdet beide nicht an der Quelle besteuert',
    'Nessuno dei due paga l’imposta alla fonte',
  ),
  open: T(
    'Whether either of you is taxed at source isn’t known yet',
    'On ne sait pas encore si l’un de vous deux est imposé à la source',
    'Ob ihr an der Quelle besteuert werdet, ist noch offen',
    'Non si sa ancora se uno di voi due paga l’imposta alla fonte',
  ),
};

/** Taxed at source because of the permit (the questionnaire's derive). */
const NO_C = T(' (no C permit)', ' (sans permis C)', ' (kein Ausweis C)', ' (senza permesso C)');

const BAREME_IS: Record<Who | 'both', Text> = {
  p1: T('Your barème is', 'Votre barème est', 'Dein Tarif ist', 'La tua tariffa è'),
  p2: T(
    'Your spouse or partner’s barème is',
    'Le barème de votre conjoint ou partenaire est',
    'Der Tarif deines Partners oder deiner Partnerin ist',
    'La tariffa del tuo coniuge o partner è',
  ),
  both: T('Your barème is', 'Votre barème est', 'Euer Tarif ist', 'La vostra tariffa è'),
};

const CANT: Record<Who | 'both', Text> = {
  p1: T(
    'Taxpresso can’t work out your barème yet',
    'Taxpresso ne peut pas encore déduire votre barème',
    'Taxpresso kann deinen Tarif noch nicht ableiten',
    'Taxpresso non può ancora dedurre la tua tariffa',
  ),
  p2: T(
    'Taxpresso can’t work out your spouse or partner’s barème yet',
    'Taxpresso ne peut pas encore déduire le barème de votre conjoint ou partenaire',
    'Taxpresso kann den Tarif deines Partners oder deiner Partnerin noch nicht ableiten',
    'Taxpresso non può ancora dedurre la tariffa del tuo coniuge o partner',
  ),
  both: T(
    'Taxpresso can’t work out your barème yet',
    'Taxpresso ne peut pas encore déduire votre barème',
    'Taxpresso kann euren Tarif noch nicht ableiten',
    'Taxpresso non può ancora dedurre la vostra tariffa',
  ),
};

const TAKEN: Record<Who, Text> = {
  p1: T(
    'Your tax taken at source for {year}',
    'Votre impôt retenu à la source pour {year}',
    'Deine an der Quelle abgezogene Steuer {year}',
    'La tua imposta trattenuta alla fonte per il {year}',
  ),
  p2: T(
    'Your spouse or partner’s tax taken at source for {year}',
    'L’impôt retenu à la source de votre conjoint ou partenaire pour {year}',
    'Die an der Quelle abgezogene Steuer deines Partners oder deiner Partnerin {year}',
    'L’imposta trattenuta alla fonte del tuo coniuge o partner per il {year}',
  ),
};

const CREDITED: Record<Who, Text> = {
  p1: T(
    'Tax was taken at source from you in {year} all the same',
    'De l’impôt a tout de même été retenu à la source sur vos revenus en {year}',
    'Dir wurde {year} trotzdem Steuer an der Quelle abgezogen',
    'Nel {year} ti è stata comunque trattenuta l’imposta alla fonte',
  ),
  p2: T(
    'Tax was taken at source from your spouse or partner in {year} all the same',
    'De l’impôt a tout de même été retenu à la source sur les revenus de votre conjoint ou partenaire en {year}',
    'Deinem Partner oder deiner Partnerin wurde {year} trotzdem Steuer an der Quelle abgezogen',
    'Nel {year} al tuo coniuge o partner è stata comunque trattenuta l’imposta alla fonte',
  ),
};

const BOX_12 = T(
  'The salary certificate shows it (box 12).',
  'Le certificat de salaire l’indique (chiffre 12).',
  'Der Lohnausweis zeigt sie (Ziffer 12).',
  'Il certificato di salario la indica (cifra 12).',
);

/** One person's part of a fact, before the parts the same for both of a couple are merged. */
interface Part {
  kind: 'who' | 'tariff' | 'withheld';
  person: Who;
  /**
   * Equal for both of a couple when the words are: the fact is said once, with both sources.
   * Withheld facts are never merged: each comes from the person's own documents.
   */
  key: string;
  text: (who: Who | 'both', lang: UiLang) => string;
  why?: (lang: UiLang) => string;
  source?: string;
  estimate?: true;
}

/**
 * The facts of tax at source for "About you" (docs/design/simple.md): who is taxed at source, the
 * barème, and each person's tax withheld or what gives it, each one short sentence with why and
 * its sources. What is the same for both of a couple is said once. The same facts as
 * sourceTaxLines, which list_optimizations says in full.
 */
export function sourceTaxFacts(st: SourceTax): SourceTaxFact[] {
  const parts: Part[] = [];
  const subject = st.subject;
  const year = String(st.taxYear);
  const say = wordsOf(st);
  for (const p of st.people) {
    const person = p.person;
    if (p.atSource === undefined) {
      if (p.incomeSources?.some((s) => SALARY_LIKE.includes(s))) {
        parts.push({
          kind: 'who',
          person,
          key: 'open',
          text: (who, lang) => `${say(who === 'both' ? BOTH.open : WHO_IS[who].open, lang)}.`,
        });
      }
      continue;
    }
    const because = p.because ?? (p.how === 'answered' ? ANSWERED : NO_SALARY);
    const reason = p.source ?? (p.atSource ? subject?.who : undefined);
    const state = p.atSource ? 'yes' : 'no';
    // Taxed at source because of the permit, worked out (the only derived "yes").
    const permit = p.atSource && p.how === 'derived' && p.because !== undefined;
    parts.push({
      kind: 'who',
      person,
      key: `${state}|${permit}|${because.en}`,
      text: (who, lang) =>
        `${say(who === 'both' ? BOTH[state] : WHO_IS[who][state], lang)}${permit ? say(NO_C, lang) : ''}.`,
      why: (lang) => say(because, lang),
      ...(reason ? { source: reason } : {}),
    });
    if (!p.atSource) {
      const credited = p.creditedCentimes;
      if (credited !== undefined) {
        parts.push({
          kind: 'withheld',
          person,
          key: person,
          text: (_, lang) =>
            `${say(CREDITED[person], lang).replace('{year}', year)}${colon(lang)}${chf(credited, lang)}.`,
          why: (lang) => `${say(W.creditedWhy, lang)} ${say(BOX_12, lang)}`,
          ...(subject ? { source: subject.toOrdinary } : {}),
        });
      }
      continue;
    }
    const t = p.derivedTariff;
    const tariffSource = t?.sources.length ? t.sources.join('; ') : undefined;
    const withSource = tariffSource ? { source: tariffSource } : {};
    if (p.documentTariff) {
      const code = p.documentTariff;
      const differs = t?.code !== undefined && t.code !== code ? t.code : undefined;
      parts.push({
        kind: 'tariff',
        person,
        key: `payslip|${code}|${differs ?? ''}`,
        text: (who, lang) => `${say(BAREME_IS[who], lang)} ${code}, ${say(W.fromPayslip, lang)}.`,
        ...(differs ? { why: (lang: UiLang) => `${capital(say(W.wins, lang))} ${differs}.` } : {}),
        ...withSource,
      });
    } else if (t?.code && t.why) {
      const code = t.code;
      const why = (lang: UiLang) => `${capital(tariffWhy(st, t, lang))}.`;
      parts.push({
        kind: 'tariff',
        person,
        key: `derived|${code}|${why('en')}`,
        text: (who, lang) => `${say(BAREME_IS[who], lang)} ${code}.`,
        why,
        ...withSource,
      });
    } else if (t?.open) {
      const open = t.open;
      parts.push({
        kind: 'tariff',
        person,
        key: `open|${open}`,
        text: (who, lang) => `${say(CANT[who], lang)}.`,
        why: (lang) => `${capital(say(OPEN[open], lang))}. ${say(W.payslipShows, lang)}`,
        ...withSource,
      });
    }
    const taken = (lang: UiLang) => say(TAKEN[person], lang).replace('{year}', year);
    const held = p.withheld;
    if (held) {
      parts.push({
        kind: 'withheld',
        person,
        key: person,
        text: (_, lang) =>
          `${taken(lang)}${colon(lang)}${held.estimate ? `${say(W.about, lang)} ` : ''}${chf(held.centimes, lang)}.`,
        why: (lang) => `${capital(withheldWhy(st, held, p.pay, lang))}.`,
        ...(held.sources.length ? { source: held.sources.join('; ') } : {}),
        ...(held.estimate ? { estimate: true as const } : {}),
      });
    } else if (p.missing.length) {
      const missing = p.missing;
      parts.push({
        kind: 'withheld',
        person,
        key: person,
        text: (_, lang) => `${taken(lang)}${colon(lang)}${say(W.notKnown, lang)}`,
        why: (lang) => `${capital(missing.map((m) => say(MISSING[m], lang)).join(sep(lang)))}.`,
        ...(missing.includes('benefits') ? { source: st.benefitsTaxedByInsurer } : {}),
      });
    }
  }
  const fact = (p: Part, who: Who | 'both'): SourceTaxFact => ({
    who,
    text: inEach((lang) => p.text(who, lang)),
    ...(p.why ? { why: inEach(p.why) } : {}),
    ...(p.source ? { source: p.source } : {}),
    ...(p.estimate ? { estimate: true as const } : {}),
  });
  const out: SourceTaxFact[] = [];
  for (const kind of ['who', 'tariff', 'withheld'] as const) {
    const of = parts.filter((p) => p.kind === kind);
    const [a, b] = of;
    if (st.couple && kind !== 'withheld' && a && b && of.length === 2 && a.key === b.key) {
      // The same words for both: said once, with the sources of both (benefits add their own).
      const cited = [
        ...new Set([a.source, b.source].flatMap((s) => (s ? s.split('; ') : []))),
      ].join('; ');
      out.push(fact({ ...a, ...(cited ? { source: cited } : {}) }, 'both'));
    } else {
      out.push(...of.map((p) => fact(p, p.person)));
    }
  }
  return out;
}

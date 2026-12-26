// Ordinary taxation after source tax (TOU), SPEC.md section 8, group C: the tax withheld at source
// for the year next to the ordinary tax on the same income, when TOU is compulsory, the 31 March
// deadline and that a request can't be withdrawn. Taxpresso compares; the user decides and files
// the request (DRIS/TOU form) themselves.
//
// What is a fact and what is a choice (`mode`): TOU already in place stays every year while taxed
// at source (LISP art. 4 al. 5, art. 5 al. 5), and compulsory TOU must be announced (LISP art. 4
// al. 1): both are facts, with no comparison and nothing to decide. Only when none of the
// compulsory cases applies is TOU a choice, with the comparison and the "can't be withdrawn" step.
//
// Without TOU the tax withheld is final and no deduction is added (LISP art. 5 al. 4); with it,
// the ordinary tax counts the deductions (3a, pension fund buy-ins) and the tax withheld is
// credited (LISP art. 4 al. 6). So: difference = withheld - ordinary tax with those deductions.
//
// The same holds in the other cantons (nachträgliche ordentliche Veranlagung, NOV), on the federal
// law (ch-na-law-lifd art. 89 and 89a) and the canton's own cases: `law`, from packages/rules-ch,
// source-tax/cantons. Without it the household is Geneva's.
import type { SourceTaxLaw } from '@taxpresso/rules-ch';
import { type TouThresholds, TOU_FACTS, touDeadline, touThresholds } from '@taxpresso/rules-ge';
import {
  type Assumption,
  type Deduction,
  estimateSources,
  type HouseholdInput,
  ordinaryTaxEstimator,
  type TaxEstimate,
  withoutChurchTax,
} from './tax-with.js';

export interface TouWithheld {
  centimes: number;
  /**
   * From documents (salary certificate box 12, the benefits attestation), a figure the user or
   * Claude read from an official statement, or the barème on the gross salary (an estimate).
   */
  from: 'certificate' | 'stated' | 'tariff';
  /** The barème used, when estimated from it. */
  tariff?: string;
}

export interface TouPerson {
  person: 'p1' | 'p2';
  taxedAtSource: boolean;
  /** Already taxed ordinarily after source tax before this year (profile.tou). */
  tou?: 'already' | 'no';
  /**
   * Gross income taxed at source for the year (salary, and benefits not paid through the
   * employer), when every part of it is known.
   */
  grossCentimes?: number;
  /** The part of that gross known so far: enough to say TOU is compulsory when it reaches the limit. */
  grossAtLeastCentimes?: number;
  /** Had a salary, benefits or self-employment income; undefined when not answered. */
  working?: boolean;
  /** Not taxed at source, but with income of their own (a salary, benefits, a pension). */
  ownIncome?: boolean;
  /** Has income the comparison doesn't count yet (a pension). */
  uncounted?: boolean;
  /** Has benefits whose amount isn't known yet (no attestation). */
  benefitsUnknown?: boolean;
  withheld?: TouWithheld;
}

export interface TouInput {
  taxYear: number;
  /** YYYY-MM-DD, to tell whether the deadline has passed. */
  today: string;
  household: HouseholdInput;
  people: TouPerson[];
  /** Other income not taxed at source over the limit; undefined when not answered. */
  otherIncome?: boolean;
  taxableWealth?: boolean;
  /** Deductions that only count with TOU: 3a paid, pension fund buy-ins. */
  deductions: Deduction[];
  /**
   * Someone taxed at source pays church tax with it, or may (their church isn't answered): the tax
   * withheld is then compared with an ordinary tax that must have it too.
   */
  churchAtSource?: boolean;
  /** Some figures come from documents the user hasn't confirmed yet. */
  unconfirmed?: boolean;
  /**
   * A departure abroad: the request (or the announcement of a compulsory TOU) goes with the
   * departure form, before leaving (ge-<year>-source-directives ch. 8.5), not by 31 March.
   */
  deadline?: { date: string; source: string };
}

export type TouReasonId =
  'gross' | 'other_income' | 'taxable_wealth' | 'previous_tou' | 'spouse_without_activity';

/** 'check': one official source lists it, another doesn't (see ge/NOTES.md). */
export type TouStatus = 'yes' | 'no' | 'unknown' | 'check';

/**
 * in_place: already in TOU, it stays (a fact). compulsory: TOU must be announced (a fact).
 * choice: none of the compulsory cases applies, the user decides. check: possibly compulsory,
 * to ask the tax office. unknown: an answer that decides it is missing.
 */
export type TouMode = 'in_place' | 'compulsory' | 'choice' | 'check' | 'unknown';

export interface TouReason {
  id: TouReasonId;
  status: TouStatus;
  source: string;
}

export type TouProblem =
  /**
   * A couple where one is taxed at source and the other isn't, with income of their own (an
   * international civil servant, for one): Taxpresso doesn't compare, the tax office does.
   */
  | 'mixed_couple'
  /** No salary or benefits known for the ordinary tax. */
  | 'no_income'
  /** Benefits whose amount isn't known yet: the ordinary tax would leave them out. */
  | 'benefits_unknown'
  /** A pension in the household: the comparison doesn't count pensions yet. */
  | 'income_not_counted';

export type TouAssumption =
  | Assumption
  | 'income_tax_only'
  | 'withheld_from_tariff'
  | 'tariff_c_correction'
  | 'values_to_confirm'
  /**
   * A canton that takes the tax month by month: the barème's figure is for the same pay each month.
   * A 13th salary or a bonus paid at once is taxed at a higher rate that month (circular 45, ch. 6.2).
   */
  | 'same_pay_each_month'
  /** Church tax is taken at source, and the canton's engine finds none for the ordinary tax. */
  | 'church_tax_left_out'
  /** Only flat deductions so far: the real ordinary tax is likely lower, TOU likely better. */
  | 'ordinary_may_be_lower';

export type TouFacts = Record<
  | 'compulsoryCases'
  | 'previousTou'
  | 'onRequest'
  | 'deadline'
  | 'irrevocable'
  | 'everyYearAfter'
  | 'spouseIncluded'
  | 'withheldCredited'
  | 'deductionsOnlyWithTou'
  | 'howToRequest',
  string
>;

export interface TouResult {
  /** Someone in the household is taxed at source. */
  applies: boolean;
  /** What TOU is for this household; only when it applies. */
  mode?: TouMode;
  compulsory: TouStatus;
  reasons: TouReason[];
  withheld?: { totalCentimes: number; people: ({ person: 'p1' | 'p2' } & TouWithheld)[] };
  /** Taxed at source, but no figure for the tax withheld yet. */
  missingWithheld: ('p1' | 'p2')[];
  /** The ordinary tax, compared only when TOU may be a choice (not in place, not compulsory). */
  ordinary?: TaxEstimate;
  /** Withheld minus ordinary tax: above 0, TOU would give that much back; below 0, it costs it. */
  differenceCentimes?: number;
  problem?: TouProblem;
  deadline: string;
  deadlinePassed: boolean;
  /** The amounts of the compulsory cases; another canton's others are in its law's words. */
  thresholds: {
    grossCentimes: number;
    otherIncomeCentimes?: number;
    wealthFree?: TouThresholds['wealthFree']['value'];
  };
  assumptions: TouAssumption[];
  /** Where each statement is written: Geneva's documents, or the canton's and the federal ones. */
  facts: TouFacts;
  sources: string[];
}

function worst(statuses: TouStatus[]): TouStatus {
  for (const s of ['yes', 'check', 'unknown'] as const) if (statuses.includes(s)) return s;
  return 'no';
}

const answered = (v: boolean | undefined): TouStatus =>
  v === undefined ? 'unknown' : v ? 'yes' : 'no';

/**
 * A canton that names the case and publishes no amount for it: a yes may or may not be enough, and
 * the tax office says. A no is a no.
 */
const answeredFor = (v: boolean | undefined, kind: string): TouStatus =>
  v && kind === 'not_published' ? 'check' : answered(v);

function modeOf(previous: TouStatus, compulsory: TouStatus): TouMode {
  if (previous === 'yes') return 'in_place';
  if (compulsory === 'yes') return 'compulsory';
  if (compulsory === 'check') return 'check';
  if (compulsory === 'unknown') return 'unknown';
  return 'choice';
}

/** Geneva's result has every amount of its compulsory cases. */
export type GenevaTouResult = TouResult & { thresholds: Required<TouResult['thresholds']> };

/** `law`: the canton's law on tax at source, for a canton other than Geneva. */
export function touPlan(input: TouInput): GenevaTouResult;
export function touPlan(input: TouInput, law: SourceTaxLaw | undefined): TouResult;
export function touPlan(input: TouInput, law?: SourceTaxLaw): TouResult {
  const atSource = input.people.filter((p) => p.taxedAtSource);
  const couple = input.household.couple;
  // A year without its directives' amounts throws: nothing is guessed.
  if (law && law.taxYear !== input.taxYear) {
    throw new Error(`No law on tax at source for ${law.canton} ${input.taxYear} in Taxpresso.`);
  }
  const limits = law ? undefined : touThresholds(input.taxYear);
  const grossLimit = law ? law.gross : limits!.gross;
  const facts: TouFacts = law ? law.facts : TOU_FACTS;

  const gross: TouStatus = atSource.some(
    (p) => (p.grossAtLeastCentimes ?? p.grossCentimes ?? 0) >= grossLimit.value,
  )
    ? 'yes'
    : atSource.some((p) => p.grossCentimes === undefined)
      ? 'unknown'
      : 'no';
  const previous: TouStatus = atSource.some((p) => p.tou === 'already')
    ? 'yes'
    : atSource.every((p) => p.tou !== undefined)
      ? 'no'
      : 'unknown';
  const spouse: TouStatus = !couple
    ? 'no'
    : input.people.some((p) => p.working === false)
      ? 'check'
      : input.people.every((p) => p.working === true)
        ? 'no'
        : 'unknown';
  const reasons: TouReason[] = [
    { id: 'gross', status: gross, source: grossLimit.source },
    {
      id: 'other_income',
      status: law
        ? answeredFor(input.otherIncome, law.otherIncome.kind)
        : answered(input.otherIncome),
      source: law ? law.otherIncome.source : limits!.otherIncome.source,
    },
    {
      id: 'taxable_wealth',
      status: law
        ? answeredFor(input.taxableWealth, law.wealth.kind)
        : answered(input.taxableWealth),
      source: law ? law.wealth.source : TOU_FACTS.compulsoryCases,
    },
    { id: 'previous_tou', status: previous, source: facts.previousTou },
    // Geneva's page only: no other canton lists it.
    ...(law
      ? []
      : [
          {
            id: 'spouse_without_activity' as const,
            status: spouse,
            source: TOU_FACTS.spouseWithoutActivity,
          },
        ]),
  ];

  const deadline = input.deadline?.date ?? touDeadline(input.taxYear);
  const compulsory = worst(reasons.map((r) => r.status));
  const result: TouResult = {
    applies: atSource.length > 0,
    compulsory,
    reasons,
    missingWithheld: atSource.filter((p) => !p.withheld).map((p) => p.person),
    deadline,
    deadlinePassed: input.today > deadline,
    thresholds: {
      grossCentimes: grossLimit.value,
      ...(limits
        ? {
            otherIncomeCentimes: limits.otherIncome.value,
            wealthFree: limits.wealthFree.value,
          }
        : {}),
    },
    assumptions: [],
    facts,
    sources: [
      facts.compulsoryCases,
      facts.deadline,
      facts.irrevocable,
      facts.everyYearAfter,
      ...estimateSources({ ...input.household, taxYear: input.taxYear as 2025 | 2026 }),
    ],
  };
  if (!result.applies) return result;
  const mode = modeOf(previous, compulsory);
  result.mode = mode;

  const withheldPeople = atSource
    .filter((p) => p.withheld)
    .map((p) => ({ person: p.person, ...p.withheld! }));
  if (withheldPeople.length) {
    result.withheld = {
      totalCentimes: withheldPeople.reduce((sum, p) => sum + p.centimes, 0),
      people: withheldPeople,
    };
  }
  const assumptions: TouAssumption[] = [];
  if (withheldPeople.some((p) => p.from === 'tariff')) {
    assumptions.push('withheld_from_tariff');
    if (law?.model.value === 'month') assumptions.push('same_pay_each_month');
  }
  if (law && input.churchAtSource && withoutChurchTax(input.household)) {
    assumptions.push('church_tax_left_out');
  }
  if (input.unconfirmed) assumptions.push('values_to_confirm');
  // TOU in place or compulsory: a fact, nothing to compare or decide.
  if (mode === 'in_place' || mode === 'compulsory') return { ...result, assumptions };

  // One spouse taxed at source, the other not but with income of their own.
  if (couple && input.people.some((p) => !p.taxedAtSource && p.ownIncome)) {
    return { ...result, problem: 'mixed_couple', assumptions };
  }
  if (input.people.some((p) => p.uncounted)) {
    return { ...result, problem: 'income_not_counted', assumptions };
  }
  if (input.people.some((p) => p.benefitsUnknown)) {
    return { ...result, problem: 'benefits_unknown', assumptions };
  }
  const estimator = ordinaryTaxEstimator(input.household);
  if (!estimator) return { ...result, problem: 'no_income', assumptions };

  // Read the other way round than for a saving: fewer deductions make the ordinary tax too high.
  const all: TouAssumption[] = [
    ...estimator.assumptions.map((a) =>
      a === 'flat_deductions_only' ? ('ordinary_may_be_lower' as const) : a,
    ),
    'income_tax_only',
    ...assumptions.filter((a) => a !== 'values_to_confirm'),
  ];
  // Both spouses working: tariff C, whose tax Geneva's AFC may correct on both real incomes.
  if (!law && couple && input.people.every((p) => p.working !== false)) {
    all.push('tariff_c_correction');
  }
  if (input.unconfirmed) all.push('values_to_confirm');
  const ordinary = estimator.taxWith(input.deductions);
  return {
    ...result,
    ordinary,
    ...(result.withheld && result.missingWithheld.length === 0
      ? { differenceCentimes: result.withheld.totalCentimes - ordinary.totalCentimes }
      : {}),
    assumptions: all,
  };
}

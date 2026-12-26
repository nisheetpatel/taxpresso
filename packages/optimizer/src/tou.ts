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
  /**
   * From the barème, while how the pay came isn't known: what would settle the figure. `centimes`
   * is then for the same pay each month, `lowCentimes` the least it can be (absent: the same), and
   * `highCentimes` the most, absent when nothing bounds it (the months not known, for one).
   */
  open?: PayNeed[];
  lowCentimes?: number;
  highCentimes?: number;
}

/** What settles the tax withheld when no document shows it: months worked, a 13th salary, a bonus. */
export type PayNeed = 'months' | 'extra_pay' | 'bonus';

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
  /**
   * The most it can be, when a year of arrival or departure hides how much of the pay came once: a
   * bonus counts as it is, monthly pay over a whole year (ch-na-ordonnance-impot-source art. 9 al. 5).
   */
  grossAtMostCentimes?: number;
  /** Had a salary, benefits or self-employment income; undefined when not answered. */
  working?: boolean;
  /** Not taxed at source, but with income of their own (a salary, benefits, a pension). */
  ownIncome?: boolean;
  /** Self-employed, beside or instead of a salary: income not taxed at source. */
  selfEmployed?: boolean;
  /** The year's profit of that work, once it is known. */
  ownWorkCentimes?: number;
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
  /**
   * A property the household owns: its rental value or rent is income not taxed at source, and its
   * tax value less its debts is wealth, whatever the two answers above say. An amount is absent
   * while it isn't known, and the ordinary tax of the comparison is then without the property.
   * `abroad`: what it owns is abroad only.
   */
  property?: { incomeCentimes?: number; netCentimes?: number; abroad?: true };
  /**
   * Back at source after an ordinary assessment (a separation, a divorce or the death of a Swiss or
   * C-permit spouse, a lost C permit); absent when it can't be the case.
   */
  backToSource?: 'yes' | 'no' | 'unknown';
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
   * `onDeparture`: the last day is the day they give notice, which the app doesn't know: the date
   * only tells that it has passed.
   */
  deadline?: { date: string; source: string; onDeparture?: true };
}

export type TouReasonId =
  | 'gross'
  | 'other_income'
  | 'taxable_wealth'
  | 'previous_tou'
  | 'back_to_source'
  | 'spouse_without_activity';

/**
 * 'check': neither the documents nor the answers settle it, `why` says what is open (for the spouse
 * without activity, one official source lists it and another doesn't: see ge/NOTES.md).
 */
export type TouStatus = 'yes' | 'no' | 'unknown' | 'check';

/** What leaves a case open, and so what would settle it. */
export type TouOpen =
  /** The canton names the case and publishes no amount: its tax office says. */
  | 'not_published'
  /** They own a property, and its rental value or rent isn't known. */
  | 'home_value'
  /** The property is abroad, and the documents don't settle whether or from what it counts. */
  | 'home_abroad'
  /** The property less its debts reaches the amount, before what the canton deducts from wealth. */
  | 'property_wealth'
  /** Self-employed, with an income that isn't known. */
  | 'own_work'
  /** The pay of part of a year, and how much of it came once isn't known. */
  | 'one_off';

/**
 * in_place: already in TOU, it stays (a fact). compulsory: TOU must be announced (a fact).
 * choice: none of the compulsory cases applies, the user decides. check: possibly compulsory,
 * to ask the tax office. unknown: an answer that decides it is missing.
 */
export type TouMode = 'in_place' | 'compulsory' | 'choice' | 'check' | 'unknown';

export interface TouReason {
  id: TouReasonId;
  status: TouStatus;
  /** With 'check'. */
  why?: TouOpen;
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
  | 'income_not_counted'
  /** A property whose rental value or rent isn't known, or that Taxpresso can't prepare. */
  | 'property_not_counted';

export type TouAssumption =
  | Assumption
  | 'income_tax_only'
  | 'withheld_from_tariff'
  | 'tariff_c_correction'
  | 'values_to_confirm'
  /**
   * How the pay came isn't known: the barème's figure is for the same pay each month. A 13th salary,
   * a bonus or fewer months of work raise the rate (circular 45, ch. 6.2 and 7.3.4).
   */
  | 'same_pay_each_month'
  /** Church tax is taken at source, and the canton's engine finds none for the ordinary tax. */
  | 'church_tax_left_out'
  /** Only flat deductions so far: the real ordinary tax is likely lower, TOU likely better. */
  | 'ordinary_may_be_lower';

export type TouFacts = Record<
  | 'compulsoryCases'
  | 'previousTou'
  | 'backToSource'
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
  taxYear: number;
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
  /**
   * Instead of `differenceCentimes`, while how the pay came leaves the tax withheld open: the least
   * and the most the difference can be, and what settles it.
   */
  open?: { needs: PayNeed[]; lowCentimes: number; highCentimes?: number };
  problem?: TouProblem;
  /** The last day to ask; with `deadlineOn`, only what tells whether it has passed. */
  deadline: string;
  /** The last day is the day they give notice of their departure abroad, not a date to show. */
  deadlineOn?: 'departure';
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

type Verdict = Pick<TouReason, 'status' | 'why'>;

const ORDER = ['yes', 'check', 'unknown', 'no'] as const satisfies readonly TouStatus[];

/** The verdict that counts: one yes is enough, and an open point is never a no. */
function worst(verdicts: Verdict[]): Verdict {
  for (const s of ORDER) {
    const v = verdicts.find((x) => x.status === s);
    if (v) return v;
  }
  return { status: 'no' };
}

const answered = (v: boolean | undefined): Verdict => ({
  status: v === undefined ? 'unknown' : v ? 'yes' : 'no',
});
const check = (why: TouOpen): Verdict => ({ status: 'check', why });

/**
 * A canton that names the case and publishes no amount for it: a yes may or may not be enough, and
 * the tax office says. A no is a no.
 */
const answeredFor = (v: boolean | undefined, kind: string): Verdict =>
  v && kind === 'not_published' ? check('not_published') : answered(v);

type Limit = { kind: 'at_least' | 'above'; centimes: number };
const reaches = (limit: Limit, centimes: number): boolean =>
  limit.kind === 'above' ? centimes > limit.centimes : centimes >= limit.centimes;

/** The gross pay taxed at source, against the limit of CHF 120,000 per person. */
function grossOf(p: TouPerson, limit: number): Verdict {
  if ((p.grossAtLeastCentimes ?? p.grossCentimes ?? 0) >= limit) return { status: 'yes' };
  if (p.grossCentimes !== undefined) return { status: 'no' };
  if (p.grossAtMostCentimes === undefined) return { status: 'unknown' };
  return p.grossAtMostCentimes >= limit ? check('one_off') : { status: 'no' };
}

/**
 * Income not taxed at source: the answer, and what Taxpresso knows without it. A property has a
 * rental value or a rent, and work of one's own earns something, so a "no" never settles those.
 */
function otherIncomeOf(
  input: TouInput,
  law: SourceTaxLaw | undefined,
  genevaLimit: number,
): Verdict {
  const limit = law ? law.otherIncome : { kind: 'at_least' as const, centimes: genevaLimit };
  const verdicts = [answeredFor(input.otherIncome, limit.kind)];
  if (input.people.some((p) => p.selfEmployed)) {
    const profit = input.people.reduce((sum, p) => sum + (p.ownWorkCentimes ?? 0), 0);
    const enough =
      limit.kind === 'any' ||
      law?.selfEmployment !== undefined ||
      (limit.kind !== 'not_published' && reaches(limit, profit));
    verdicts.push(
      enough
        ? { status: 'yes' }
        : check(limit.kind === 'not_published' ? 'not_published' : 'own_work'),
    );
  }
  if (input.property) verdicts.push(propertyIncome(input.property, limit));
  return worst(verdicts);
}

/** A property's rental value or rent against the canton's limit. */
function propertyIncome(
  property: NonNullable<TouInput['property']>,
  limit: { kind: 'at_least' | 'above'; centimes: number } | SourceTaxLaw['otherIncome'],
): Verdict {
  const income = property.incomeCentimes;
  if (income === 0) return { status: 'no' };
  if (limit.kind === 'not_published') return check('not_published');
  if (property.abroad && !('abroad' in limit && limit.abroad)) return check('home_abroad');
  if (limit.kind === 'any') return { status: 'yes' };
  if (income === undefined) return check('home_value');
  return { status: reaches(limit, income) ? 'yes' : 'no' };
}

/** Taxable wealth: the answer, and the property less its debts where that alone reaches the amount. */
function wealthOf(
  input: TouInput,
  law: SourceTaxLaw | undefined,
  geneva: TouThresholds['wealthFree']['value'] | undefined,
): Verdict {
  const answer = answeredFor(input.taxableWealth, law?.wealth.kind ?? 'above');
  const net = input.property?.netCentimes;
  if (net === undefined || net <= 0) return answer;
  const { couple, custody } = input.household;
  const children = custody === 'elsewhere' ? 0 : input.household.children;
  const open = (): Verdict => worst([answer, check('property_wealth')]);
  if (geneva) {
    const free = couple || children ? geneva.coupleOrSingleParent : geneva.single;
    return net > free + children * geneva.perDependant ? open() : answer;
  }
  const w = law!.wealth;
  if (w.kind === 'not_published') return worst([answer, check('not_published')]);
  if (w.kind === 'any') return open();
  const amount =
    couple || (children && w.singleParentAsCouple) ? (w.coupleCentimes ?? w.centimes) : w.centimes;
  const limit = { kind: w.kind, centimes: amount + children * (w.perChildCentimes ?? 0) };
  if (!reaches(limit, net)) return answer;
  return w.basis === 'net' || w.basis === 'after_debts' ? { status: 'yes' } : open();
}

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

  const gross = worst(atSource.map((p) => grossOf(p, grossLimit.value)));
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
    { id: 'gross', ...gross, source: grossLimit.source },
    {
      id: 'other_income',
      ...otherIncomeOf(input, law, limits?.otherIncome.value ?? 0),
      source: law ? law.otherIncome.source : limits!.otherIncome.source,
    },
    {
      id: 'taxable_wealth',
      ...wealthOf(input, law, limits?.wealthFree.value),
      source: law ? law.wealth.source : TOU_FACTS.compulsoryCases,
    },
    { id: 'previous_tou', status: previous, source: facts.previousTou },
    ...(input.backToSource
      ? [
          {
            id: 'back_to_source' as const,
            status: input.backToSource,
            source: facts.backToSource,
          },
        ]
      : []),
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
  const compulsory = worst(reasons).status;
  const result: TouResult = {
    taxYear: input.taxYear,
    applies: atSource.length > 0,
    compulsory,
    reasons,
    missingWithheld: atSource.filter((p) => !p.withheld).map((p) => p.person),
    deadline,
    ...(input.deadline?.onDeparture ? { deadlineOn: 'departure' as const } : {}),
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
    if (payOpen(withheldPeople)) assumptions.push('same_pay_each_month');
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
  if (input.property && input.property.incomeCentimes === undefined) {
    return { ...result, problem: 'property_not_counted', assumptions };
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
  const compared = { ...result, ordinary, assumptions: all };
  if (!result.withheld || result.missingWithheld.length) return compared;
  const open = payOpen(withheldPeople);
  const back = (withheld: number) => withheld - ordinary.totalCentimes;
  if (!open) return { ...compared, differenceCentimes: back(result.withheld.totalCentimes) };
  return {
    ...compared,
    open: {
      needs: open.needs,
      lowCentimes: back(open.lowCentimes),
      ...(open.highCentimes === undefined ? {} : { highCentimes: back(open.highCentimes) }),
    },
  };
}

/**
 * How the year's pay came, where it still changes the tax withheld: what settles it, and the least
 * and the most the household's tax withheld can be.
 */
function payOpen(
  people: TouWithheld[],
): { needs: PayNeed[]; lowCentimes: number; highCentimes?: number } | undefined {
  const low = (p: TouWithheld) => (p.open?.length ? (p.lowCentimes ?? p.centimes) : p.centimes);
  const high = (p: TouWithheld) => (p.open?.length ? p.highCentimes : p.centimes);
  const open = people.filter((p) => low(p) !== high(p));
  if (!open.length) return undefined;
  const highs = people.map(high);
  const sum = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);
  return {
    needs: (['months', 'extra_pay', 'bonus'] as const).filter((n) =>
      open.some((p) => p.open!.includes(n)),
    ),
    lowCentimes: sum(people.map(low)),
    ...(highs.includes(undefined) ? {} : { highCentimes: sum(highs as number[]) }),
  };
}

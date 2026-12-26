// One tax year's state, shared by the MCP tools and the dashboard: the vault folder, the ledger,
// the documents and the questionnaire. Claude and the UI are two views of this one state
// (SPEC.md section 3). Writes are serialized; reads never create the folder.
import {
  DOCUMENT_KINDS,
  type DocumentKind,
  type Fact,
  type FactValue,
  type KeyRegistry,
  type Ledger,
  type Owner,
  parseDate,
  type Requirement,
  Vault,
  type VaultDocument,
  type Decision,
} from '@taxpresso/ledger';
import {
  pillar3aPlan,
  type CantonPlan,
  type HouseholdInput,
  type HouseholdNoTax,
  type Pillar3aResult,
} from '@taxpresso/optimizer';
import type {
  Lang,
  QuestionnaireEngine,
  RenderedQuestion,
  Slot,
  Snapshot,
} from '@taxpresso/questionnaire';
import type { UiLang } from './lang.js';
import { replacedByDocument, ROUGH_INCOME, roughBasis } from './pages.js';
import { sourceTaxLawOf } from './source-tax-rules.js';
import {
  assessmentViews,
  consistencyChecks,
  documentFields,
  engineInputFromFacts,
  normalizeTariff,
  type AssessmentView,
  type CommuneSlug,
  type ConsistencyCheck,
  type TaxResult,
} from '@taxpresso/rules-ge';
import {
  ASSUMED_PREMIUMS,
  assumedPremiums,
  businessYear,
  normalizeCantonTariff,
  periodFromFacts,
  type PersonInput as SharedPerson,
  type SupportedCanton,
  type TaxResult as SharedTaxResult,
  type Text,
} from '@taxpresso/rules-ch';
import type { SecuritiesSummary } from '@taxpresso/intake';
import {
  CANTONS,
  readsBusiness,
  type CantonEntry,
  type CantonRegistry,
  type CantonState,
  type LedgerContext,
} from './cantons.js';
import { displayPath, type Config } from './config.js';
import { atDeparture, movedKind } from './moved.js';
import { INCOME_KEYS, incomeKnown, type IncomeKnown, withIncomeLeftOut } from './income-known.js';
import { hasOfficialStatus, statusRefused } from './official-status.js';
import { homeAtSourceOpen } from './source-tax.js';
import { pillar3aRight } from './pillar3a-right.js';
import { isEarlierYear, isoToday, isYearOver, payingYear } from './year-over.js';
import { applyBarcode, BARCODE_PENDING, readDocumentBarcodes } from './barcode.js';
import {
  applyReports,
  emptySummary,
  readSecurities,
  recogniseExports,
  recordSecurities,
  securitiesView,
  type SecuritiesView,
} from './securities.js';
import {
  currentPriorDocument,
  isPriorOrProfile,
  lastYearView,
  PRIOR_METHOD,
  recognisePriorDeclarations,
  recordPriorDeclaration,
  type LastYearView,
} from './prior.js';
import {
  coerceValue,
  fieldsOf,
  ExtractionError,
  formValue,
  normalizeBox,
  type ProposedDetails,
  type ProposedValue,
} from './extraction.js';

export type Via = 'chat' | 'dashboard';

/** A choice about a plan, as kept in decisions.json (SPEC.md sections 3 and 4). */
export interface StoredDecision extends Decision {
  via: Via;
}

/** How the estimate counts health premiums nobody gave yet (Workspace.assumedFacts). */
const PREMIUMS_NOTE: Text = {
  en: 'No health premiums yet: Taxpresso counts CHF 380 a month for each adult and CHF 100 for each child, as the federal tax calculator does. Your insurer’s certificate gives the real figure.',
  fr: `Pas encore de primes d’assurance-maladie\u00a0: Taxpresso compte CHF 380 par mois pour chaque adulte et CHF 100 pour chaque enfant, comme le simulateur fiscal de la Confédération. L’attestation de votre assurance donne le vrai montant.`,
  de: 'Noch keine Krankenkassenprämien: Taxpresso zählt CHF 380 im Monat für jede erwachsene Person und CHF 100 für jedes Kind, wie der Steuerrechner des Bundes. Die Bescheinigung deiner Krankenkasse gibt den richtigen Betrag.',
  it: 'Ancora nessun premio dell’assicurazione malattia: Taxpresso conta CHF 380 al mese per ogni adulto e CHF 100 per ogni figlio, come il calcolatore d’imposta della Confederazione. L’attestazione della tua cassa malati dà l’importo reale.',
};

/** The tax of the year's canton (Workspace.estimate). */
export type CantonEstimate =
  | {
      canton: SupportedCanton;
      entry: CantonEntry;
      result: SharedTaxResult | null;
      missing: Text[];
      notes: Text[];
      /** What it counts that nobody said yet, a sentence each (Workspace.assumedFacts). */
      taken: Text[];
    }
  | {
      canton: undefined;
      entry?: undefined;
      result: null;
      missing: Text[];
      notes: Text[];
      taken: Text[];
    };

export interface ActivityEntry {
  at: string;
  by: 'claude' | 'you';
  what:
    | 'status'
    | 'dashboard'
    | 'questions'
    | 'answer'
    | 'skip'
    | 'document'
    | 'scan'
    | 'kind'
    | 'extract'
    | 'confirm'
    | 'check'
    | 'replace'
    | 'decide'
    /** The user opened this tax year (./years.ts); detail: the year. */
    | 'year'
    /** A damaged file of the folder was put back from its copy (Vault); detail: its name. */
    | 'restored';
  /** Language-neutral: a question slot id, a document kind, a file name or a count. */
  detail?: string;
}

interface Prefs {
  version: 1;
  skipped: string[];
  waived: string[];
}

export class WorkspaceError extends Error {}

/** Why planning figures are refused for a year that is over (./planning.ts, yearOverView). */
export const yearOverPlans = (year: number, today: string) => {
  const now = payingYear(today);
  return `${year} is over: what is paid now into 3a or a pension fund counts for ${now}, not ${year}, so the plans are ${now}'s. ${
    isPrepared(now)
      ? `Offer to open ${now} (open_tax_year) and save the figure there.`
      : `This version of Taxpresso doesn't prepare ${now} yet.`
  } The ${year} return takes what was paid in ${year}, from the attestations.`;
};

/** A year this release prepares, for at least one canton. */
export const isPrepared = (year: number): boolean =>
  Object.values(CANTONS).some((c) => c.years.includes(year));

/** Ticks the user set on the document cards ("Entered"): local, in the vault, never in the ledger. */
interface Entered {
  version: 1;
  /** `${docId}|${key}|${person}` -> the value as it was when ticked (a changed value unticks). */
  entered: Record<string, string>;
  /** Copy panel rows (SPEC.md 10.5), by row id -> the value as typed when ticked. */
  form?: Record<string, string>;
}

/**
 * The tax the rough income figures gave when a document first replaced one of them (./pages.ts):
 * local, in the vault, never in the ledger, so no engine reads it. Only for "CHF 660 less than
 * your rough numbers said".
 */
interface RoughNote {
  version: 1;
  /** Centimes. */
  tax?: number;
}

const NO_PREFS: Prefs = { version: 1, skipped: [], waived: [] };
const NOTHING_ENTERED: Entered = { version: 1, entered: {} };
const NO_ROUGH: RoughNote = { version: 1 };

export interface ExtractionResult {
  saved: number;
  unchanged: number;
  /** Values the user already confirmed differently: kept, never overwritten by a proposal. */
  kept: { key: string; person: Owner; value: FactValue }[];
  /** Household answers the questions don't ask yet (the commune before the canton): not saved. */
  later: string[];
  document: VaultDocument;
}

/** One value of one document; a value about one of its accounts names the account too. */
export const enteredSlot = (docId: string, key: string, person: Owner, instance?: string) =>
  `${docId}|${key}|${person}${instance && instance !== docId ? `|${instance}` : ''}`;

/**
 * The household answers an assessment (avis de taxation) prints, which Claude may propose from it
 * with their page: the questions show them as suggestions the user confirms, like last year's
 * declaration (docs/design/simple.md). Only answers the canton's questions have.
 */
export const ASSESSMENT_HOUSEHOLD_KEYS = [
  'profile.canton',
  'profile.civil_status',
  'profile.children_count',
  'profile.commune',
] as const;
const isHouseholdAnswer = (key: string) =>
  (ASSESSMENT_HOUSEHOLD_KEYS as readonly string[]).includes(key);

/** Planning inputs the user can give in the dashboard or the chat (never filed). */
export const PLAN_KEYS = [
  'plan.gross_salary',
  // Rough yearly benefits and pensions, per person, until their attestation is in (the basics card,
  // docs/design/three-pages.md): estimates for the year still running, as the rough salary.
  'plan.replacement_income',
  'plan.pension_income',
  // Roughly what someone took out of their pension fund or pillar 3a, until its attestation is in.
  'plan.capital_pillar2',
  'plan.capital_pillar3a',
  'plan.net_salary',
  'plan.has_pension_fund',
  'plan.pillar3a_paid',
  // Pension fund buy-in, 3a catch-up and TOU (./planning.ts).
  'plan.lpp_buyin_capacity',
  'plan.lpp_buyin_amount',
  'plan.pillar3a_paid_2025',
  'plan.source_tax_withheld',
  'plan.source_tax_tariff',
  'plan.tou_other_income',
  'plan.tou_taxable_wealth',
  // How the year's pay came, for the tax at source (./source-tax.ts).
  'plan.months_worked',
  'plan.extra_pay',
  // A self-employed person's expected profit for the year, for the tax and the 3a room.
  'plan.business_profit',
  // Geneva: a property abroad's rough value and rent, with their currency ("250000 EUR"), until its
  // documents are in (abroad.ts): estimates for the return itself, not plans before 31 December.
  'plan.abroad_value',
  'plan.abroad_rent',
  // A property in Geneva, or the home its owners live in elsewhere: its rough tax value, rental
  // value or rent, and its mortgage, in francs, until its documents are in (property.ts): estimates
  // for the return itself.
  'plan.property_value',
  'plan.property_rental_value',
  'plan.property_rental_value_federal',
  'plan.property_rent',
  'plan.mortgage_balance',
  'plan.mortgage_interest',
] as const;

/** Planning values that are rough figures for the return itself: they hold for a year that is over. */
const RETURN_ESTIMATES: readonly string[] = [
  'plan.abroad_value',
  'plan.abroad_rent',
  'plan.property_value',
  'plan.property_rental_value',
  'plan.property_rental_value_federal',
  'plan.property_rent',
  'plan.mortgage_balance',
  'plan.mortgage_interest',
];

/** Plans that can only be carried out before 31 December: a buy-in, a 3a catch-up. */
const BEFORE_YEAR_END: readonly string[] = [
  'plan.lpp_buyin_capacity',
  'plan.lpp_buyin_amount',
  'plan.pillar3a_paid_2025',
];

/**
 * A self-employed person's profit after their own AVS contributions, from the year's accounts when
 * they are read: what the 3a room without a pension fund is a share of. `lessLosses`: the canton takes
 * what is left of earlier losses off it first (SelfEmploymentLaw.lossesLower3a).
 */
function profitOf(
  people: readonly SharedPerson[] | undefined,
  person: 'p1' | 'p2',
  lessLosses = false,
): number | undefined {
  const business = people?.find((p) => p.id === person)?.business;
  if (!business) return undefined;
  const year = businessYear(business);
  if (!year.hasAccounts) return undefined;
  const losses = lessLosses ? (business.priorLosses?.cantonal?.value ?? 0) : 0;
  return year.earned.amount - losses;
}
export type PlanKey = (typeof PLAN_KEYS)[number];

/** The household the plans run on (Workspace.planHousehold). */
export interface PlanHousehold {
  h: HouseholdInput;
  /** A figure taken from a document still waits for the user's OK. */
  unconfirmed: boolean;
  /** Whose pillar 3a payments this year's attestations give, not the user's own figure. */
  paidFromDocuments: ('p1' | 'p2')[];
}

export class Workspace {
  readonly config: Config;
  /** The cantons, their questionnaires and keys (./cantons.ts). */
  readonly cantons: CantonRegistry;
  readonly vault: Vault;
  #ledger: Ledger | undefined;
  #documents: VaultDocument[] = [];
  #prefs: Prefs = structuredClone(NO_PREFS);
  #entered: Entered = structuredClone(NOTHING_ENTERED);
  #rough: RoughNote = NO_ROUGH;
  /** A look at the folder under way: everyone who asks meanwhile gets the same one. */
  #refreshing: Promise<void> | undefined;
  /** This app holds the folder and is changing it: what is in memory is what counts. */
  #writing = false;
  /** A change failed halfway: what is in memory may not be what was saved. */
  #stale = false;
  /** The choices recorded about the plans, as saved (./planning.ts). */
  #decisions: readonly StoredDecision[] = [];
  /** Damaged files put back that were already said (Vault.restored). */
  #restored = 0;
  #lock: Promise<unknown> = Promise.resolve();
  readonly #activity: ActivityEntry[] = [];
  /** The securities list read from broker exports (SPEC.md 5.7), and exports that can't be read. */
  #securities: { summary: SecuritiesSummary; unreadable: string[] } | undefined;
  /** Derived results kept while nothing they read changed (./workspace.ts, memo). */
  readonly #memo = new Map<string, { key: string; value: unknown }>();
  /** Documents the folder watch sorted that the assistant hasn't heard of yet (ingest_vault). */
  #landed: string[] = [];

  constructor(config: Config, cantons: CantonRegistry) {
    this.config = config;
    this.cantons = cantons;
    this.vault = new Vault(config.vaultPath, cantons.taxYear);
  }

  /** The tax year of this workspace: its folder, its ledger and its questions (./years.ts). */
  get taxYear(): number {
    return this.cantons.taxYear;
  }

  /** Today's date, YYYY-MM-DD: the configured clock, or the computer's. */
  today(): string {
    return this.config.today?.() ?? isoToday();
  }

  /** Its 31 December has passed: its plans before that day are gone (./year-over.ts). */
  yearOver(): boolean {
    return isYearOver(this.taxYear, this.today());
  }

  /** A rough income is taken for this year: the year this release prepares, until its documents are in. */
  takesRoughIncome(): boolean {
    return !isEarlierYear(this.taxYear);
  }

  /**
   * The canton of the year (docs/design/cantons.md, section 3): the user's answer to the first
   * question or, for a return started before it was asked, the canton its answers belong to.
   */
  canton(): CantonState {
    if (!this.#ledger) return { answer: undefined, canton: undefined, from: 'none', because: [] };
    return this.cantons.state(this.#ledger);
  }

  /**
   * The user said which canton, and Taxpresso doesn't prepare it (or not for this year): nothing of
   * any canton applies, Geneva's defaults included, and the canton is never asked again.
   */
  outsideCantons(): boolean {
    const state = this.canton();
    return state.answer !== undefined && !state.canton;
  }

  /** The questionnaire of the canton (the shared questions until the canton is known). */
  get engine(): QuestionnaireEngine {
    return this.cantons.engine(this.canton().canton);
  }

  /** The ledger keys of the canton's return. */
  get keys(): KeyRegistry {
    return this.cantons.keys(this.canton().canton);
  }

  /**
   * Loads what is in the folder, and loads it again when another app changed it (two apps
   * open at once: each has its own copy of Taxpresso). A missing folder is an empty return. Call
   * it before reading anything here.
   */
  ready(): Promise<void> {
    if (this.#writing && this.#ledger) return Promise.resolve();
    return this.#refresh();
  }

  #refresh(): Promise<void> {
    this.#refreshing ??= this.#load().finally(() => {
      this.#refreshing = undefined;
    });
    return this.#refreshing;
  }

  /** Reads every file of the folder, then takes all of it over at once. */
  async #load(): Promise<void> {
    if (this.#ledger && !this.#stale && !(await this.vault.changedElsewhere())) return;
    const ledger = await this.vault.loadLedger(this.cantons.ledgerKeys);
    const documents = await this.vault.loadDocuments();
    const prefs = {
      ...NO_PREFS,
      ...(await this.vault.readState<Partial<Prefs>>('questionnaire.json', {})),
    };
    const entered = await this.vault.readState('entered.json', NOTHING_ENTERED);
    const rough = await this.vault.readState('rough.json', NO_ROUGH);
    const { decisions } = await this.vault.readState<{ decisions?: StoredDecision[] }>(
      'decisions.json',
      {},
    );
    const securities = await this.#securitiesOf(documents);
    this.#ledger = ledger;
    this.#documents = documents;
    this.#prefs = structuredClone(prefs);
    this.#entered = structuredClone(entered);
    this.#rough = structuredClone(rough);
    this.#decisions = Array.isArray(decisions) ? decisions : [];
    this.#securities = securities && {
      summary: securities.summary,
      unreadable: securities.unreadable.map((d) => d.filename),
    };
    this.#memo.clear();
    this.#stale = false;
    for (const name of this.vault.restored.slice(this.#restored)) {
      this.record('you', 'restored', name);
    }
    this.#restored = this.vault.restored.length;
  }

  /** The choices recorded about the plans, oldest first (decisions.json). */
  get decisions(): readonly StoredDecision[] {
    return this.#decisions;
  }

  /** Records a choice once `make` has checked it against the state on disk (./planning.ts). */
  async decide(make: () => StoredDecision, via: Via): Promise<StoredDecision> {
    return this.#write(async () => {
      this.#usable();
      const decision = make();
      const decisions = [...this.#decisions, decision];
      await this.vault.writeState('decisions.json', { version: 1, decisions });
      this.#decisions = decisions;
      this.record(via === 'chat' ? 'claude' : 'you', 'decide');
      return decision;
    });
  }

  get ledger(): Ledger {
    if (!this.#ledger) throw new WorkspaceError('Workspace not loaded');
    return this.#ledger;
  }

  get documents(): readonly VaultDocument[] {
    return this.#documents;
  }

  get skipped(): readonly string[] {
    return this.#prefs.skipped;
  }

  /** The tax the rough income figures gave when a document first replaced one (centimes). */
  roughTaxNoted(): number | undefined {
    return this.#rough.tax;
  }

  record(by: ActivityEntry['by'], what: ActivityEntry['what'], detail?: string): void {
    this.#activity.unshift({
      at: new Date().toISOString(),
      by,
      what,
      ...(detail ? { detail } : {}),
    });
    this.#activity.length = Math.min(this.#activity.length, 20);
  }

  activity(): ActivityEntry[] {
    return this.#activity.map((a) => ({ ...a }));
  }

  snapshot() {
    return this.engine.snapshot(this.ledger, this.#taken());
  }

  /** A canton taken from earlier answers counts as the answer until the user gives one. */
  #taken(): Record<string, FactValue> {
    const state = this.canton();
    return state.from === 'earlier_answers' && state.answer
      ? { 'profile.canton': state.answer }
      : {};
  }

  /**
   * The household as the user gave it for the year before (canton, commune, civil status,
   * children, kinds of income, permit), each as a suggestion to confirm: only in a year where
   * nothing was answered, added or suggested yet. No amount comes along: they change every year.
   */
  async suggestFrom(earlier: Workspace): Promise<void> {
    await Promise.all([this.ready(), earlier.ready()]);
    if (this.documents.length || this.ledger.view().length) return;
    const basics = earlier
      .snapshot()
      .slots.filter((s) => s.question.group === 'basics' && s.value !== undefined);
    if (!basics.length) return;
    await this.#write(async () => {
      for (const s of basics) {
        this.ledger.append({
          key: s.question.key,
          person: s.person,
          value: s.value!,
          status: 'extracted',
          source: { method: 'earlier_year', taxYear: earlier.taxYear },
        });
      }
      await this.vault.saveLedger(this.ledger);
    });
  }

  next(): Slot | undefined {
    return this.engine.next(this.snapshot(), this.#prefs.skipped);
  }

  /**
   * What the answers put outside Taxpresso, once settled: a question still to be asked that can
   * change it comes first (the spouse's permit). Skipped, it no longer holds anything back.
   */
  notSupported(): { slotId: string; what: Text }[] {
    return this.engine
      .notSupported(this.snapshot())
      .filter((n) => !n.waitsFor?.some((id) => !this.skipped.includes(id)));
  }

  requirements(): Requirement[] {
    const snap = this.snapshot();
    const all = this.engine.requirements(snap, this.activeDocuments(), this.#prefs.waived);
    const leaving = movedKind(snap.answers.get('profile.moved|household')) === 'departure';
    if (!leaving || this.canton().canton?.code !== 'GE') return all;
    return all.map((r) => ({
      ...r,
      label: atDeparture(r.label),
      reason: atDeparture(r.reason),
      ...(r.explain ? { explain: atDeparture(r.explain) } : {}),
    }));
  }

  /** Documents that count: every one not replaced by another. */
  activeDocuments(): VaultDocument[] {
    return this.#documents.filter((d) => !d.replacedBy);
  }

  /** The ledger's current view without values from documents that were replaced or are gone. */
  countedFacts(): Fact[] {
    const active = new Set(this.activeDocuments().map((d) => d.id));
    return this.ledger
      .view()
      .filter((f) => f.source.docId === undefined || active.has(f.source.docId));
  }

  /** Whose income is still unknown, although they said what they live on (./income-known.ts). */
  incomeKnown(): IncomeKnown {
    const { people, answers } = this.snapshot();
    return incomeKnown(people, answers, this.countedFacts(), readsBusiness(this.canton().canton));
  }

  /** Someone gave an income, rough or from a document, also while an answer the tax needs is open. */
  incomeGiven(): boolean {
    return this.countedFacts().some((f) => INCOME_KEYS.has(f.key) && typeof f.value === 'number');
  }

  /** "Check this" items (SPEC.md section 5.8): derived on every read, never stored. */
  checks(): ConsistencyCheck[] {
    return consistencyChecks({
      taxYear: this.engine.taxYear,
      documents: this.activeDocuments(),
      facts: this.countedFacts(),
    });
  }

  /** The tax office's assessments, compared with what was declared (SPEC.md section 10.8). */
  assessments(): AssessmentView[] {
    // What was declared for this year: values from documents of another year are left out.
    const otherYear = new Set(
      this.activeDocuments()
        .filter((d) => d.taxYear !== undefined && d.taxYear !== this.engine.taxYear)
        .map((d) => d.id),
    );
    const facts = this.countedFacts().filter(
      (f) => f.source.docId === undefined || !otherYear.has(f.source.docId),
    );
    return assessmentViews(this.activeDocuments(), facts);
  }

  /**
   * The tax from the rules engine (SPEC.md section 7), from the values that count, on every read;
   * never stored. Null result when an answer the engine needs is missing (`missing` says which).
   */
  taxEstimate(estimate = this.estimate()): {
    result: TaxResult | null;
    missing: Text[];
    notes: Text[];
  } {
    const e = estimate;
    // Geneva's engine gives Geneva's result (./cantons.ts).
    if (e.canton === 'GE') {
      return { result: e.result as TaxResult | null, missing: e.missing, notes: e.notes };
    }
    return { result: null, missing: e.missing, notes: e.notes };
  }

  /**
   * The tax of the canton of the year (SPEC.md section 7), from the values that count, on every
   * read; never stored: the canton's registry entry reads the ledger and runs its engine
   * (./cantons.ts), with the federal tax; nothing without the canton. It counts what everyone
   * pays and nobody gave yet, takes the ordinary case for what is still open (assumedFacts), and
   * says so; knownEstimate doesn't.
   */
  estimate(): CantonEstimate {
    return this.memo('estimate', '', () => {
      const e = this.#estimate(this.ledgerContext(this.assumedFacts()));
      return e.result ? { ...e, taken: this.#assumed().say } : e;
    });
  }

  /** The same from the user's own values only: what the return itself holds, and is filed. */
  knownEstimate(): CantonEstimate {
    return this.assumedFacts().length
      ? this.memo('knownEstimate', '', () => this.#estimate(this.ledgerContext()))
      : this.estimate();
  }

  /**
   * What nobody gave yet, for the estimate and the plans' savings, never written to the ledger: the
   * ordinary case of the questions still open that a first figure needs (the questionnaire's
   * `assume`; docs/design/simple.md, "The first figure") and the health premiums.
   */
  assumedFacts(): Fact[] {
    return this.#assumed().facts;
  }

  /** The questions an estimate stands in for (`assumedFacts`): each takes an answer already. */
  openForNow(): Slot[] {
    return this.#assumed().open;
  }

  /**
   * The same for the plans, which show a saving before the civil status is known: one person alone,
   * which they say (`householdAssumed`).
   */
  #planFacts(): Fact[] {
    const key = 'profile.civil_status';
    if (this.snapshot().answers.has(`${key}|household`)) return this.assumedFacts();
    const alone = this.#assumed({ [`${key}|household`]: 'single' });
    return [...alone.facts, this.#assumedFact(key, 'household', 'single')];
  }

  #assumedFact(key: string, person: Owner, value: FactValue): Fact {
    return {
      id: `assumed:${key}:${person}`,
      key,
      person,
      taxYear: this.engine.taxYear,
      value,
      status: 'estimate',
      source: { method: 'user' },
      createdAt: this.today(),
    };
  }

  #assumed(also: Record<string, FactValue> = {}): { facts: Fact[]; say: Text[]; open: Slot[] } {
    return this.memo(`assumed${Object.keys(also).join()}`, '', () => {
      const premiums = this.#assumedPremiums();
      const say = premiums.length ? [PREMIUMS_NOTE] : [];
      if (!this.canton().canton) return { facts: premiums, say, open: [] };
      // Someone who gave a pay, a pension or a profit has that kind of income.
      const from: Record<string, FactValue> = { ...this.#taken(), ...also };
      for (const f of this.countedFacts()) {
        const kind = ROUGH_INCOME.find((r) => r.key === f.key)?.kind;
        if (!kind || typeof f.value !== 'number' || f.value <= 0) continue;
        const key = `profile.income_sources|${f.person}`;
        from[key] = [...new Set([...((from[key] as string[] | undefined) ?? []), kind])];
      }
      const open = this.engine.assumptions(this.ledger, from);
      return {
        facts: [
          ...premiums,
          ...open.values.map((v) => this.#assumedFact(v.key, v.person, v.value)),
        ],
        say: [...open.say, ...say],
        open: open.open,
      };
    });
  }

  /**
   * Health premiums nobody gave yet, as the federal tax calculator counts them (rules-ch,
   * assumedPremiums). None for a year someone came or left, which has premiums for part of it only.
   */
  #assumedPremiums(): Fact[] {
    if (this.countedFacts().some((f) => f.key === 'health.premiums')) return [];
    const { answers, people } = this.snapshot();
    if (movedKind(answers.get('profile.moved|household'))) return [];
    const elsewhere = answers.get('profile.children_custody|household') === 'elsewhere';
    const children = elsewhere ? 0 : Number(answers.get('profile.children_count|household') ?? 0);
    return [
      {
        id: ASSUMED_PREMIUMS,
        key: 'health.premiums',
        person: 'household',
        taxYear: this.engine.taxYear,
        value: assumedPremiums(people.length, children).value,
        status: 'estimate',
        source: { method: 'user' },
        createdAt: this.today(),
      },
    ];
  }

  /**
   * What every derived result reads, as one key: the ledger (append-only, so its size), the
   * documents (their kind, owner, year, how they were read, what replaced them) and the day.
   * The dashboard asks for its state every second; with this, an unchanged return costs nothing.
   */
  stateKey(): string {
    return `${this.#ledger?.size ?? -1}|${this.today()}|${JSON.stringify(this.#documents)}`;
  }

  /**
   * A derived result, computed again only when the state it reads changed (stateKey, plus `extra`
   * for what lives outside the ledger, such as the TOU decisions). Values never change: the same
   * inputs give the same result, only sooner.
   */
  memo<T>(name: string, extra: string, fn: () => T): T {
    const key = `${this.stateKey()}|${extra}`;
    const hit = this.#memo.get(name);
    if (hit && hit.key === key) return hit.value as T;
    const value = fn();
    this.#memo.set(name, { key, value });
    return value;
  }

  #estimate(context: LedgerContext): CantonEstimate {
    const state = this.canton();
    const canton = state.canton;
    if (canton) {
      const e = canton.estimate(context);
      // A legitimation card, or a status no document settles: no tax, in every canton.
      const refused = e.result && hasOfficialStatus(this.snapshot().answers);
      return {
        canton: canton.code,
        entry: canton,
        taken: [],
        ...e,
        ...(e.result
          ? {
              result: refused
                ? statusRefused(e.result)
                : withIncomeLeftOut(e.result, this.incomeKnown()),
            }
          : {}),
      };
    }
    // A canton Taxpresso covers, but not for this year: nothing is computed (fail closed).
    if (state.notOffered) {
      const year = this.taxYear;
      return {
        canton: undefined,
        result: null,
        missing: [
          {
            en: `a canton it prepares ${year} returns for (${state.notOffered.name.en} isn't one yet)`,
            fr: `un canton pour lequel il prépare les déclarations ${year} (${state.notOffered.name.fr} n’en fait pas encore partie)`,
            de: `einen Kanton, für den es Steuererklärungen ${year} vorbereitet (${state.notOffered.name.de} gehört noch nicht dazu)`,
            it: `un cantone per cui prepara le dichiarazioni ${year} (${state.notOffered.name.it} non è ancora tra questi)`,
          },
        ],
        notes: [],
        taken: [],
      };
    }
    // Another canton, answered: nothing is missing, it isn't prepared (outsideCantons).
    if (state.answer) return { canton: undefined, result: null, missing: [], notes: [], taken: [] };
    return {
      canton: undefined,
      result: null,
      missing: [
        {
          en: 'the canton where you lived on 31 December',
          fr: 'le canton où vous habitiez au 31 décembre',
          de: 'den Kanton, in dem du am 31. Dezember gewohnt hast',
          it: 'il cantone in cui abitavi il 31 dicembre',
        },
      ],
      notes: [],
      taken: [],
    };
  }

  /** What a canton's tax is computed from: the values that count, for the year's household. */
  ledgerContext(assumed: readonly Fact[] = []): LedgerContext {
    // What a child's age settles (Question.settledBy) stands where its own answer would.
    const settled = this.snapshot()
      .derived.filter((s) => s.question.settledBy)
      .map((s): Fact => ({
        id: `settled:${s.id}`,
        key: s.question.key,
        person: s.person,
        taxYear: this.engine.taxYear,
        value: s.value!,
        status: 'stated',
        source: { method: 'user' },
        createdAt: this.today(),
      }));
    const known = settled.length
      ? this.countedFacts().filter(
          (f) => !settled.some((s) => s.key === f.key && s.person === f.person),
        )
      : this.countedFacts();
    return {
      taxYear: this.engine.taxYear,
      facts: [...known, ...settled, ...assumed],
      documents: this.activeDocuments(),
      people: this.snapshot().people.filter((p): p is 'p1' | 'p2' => p === 'p1' || p === 'p2'),
      ...(homeAtSourceOpen(this) ? { homeAtSourceOpen: true } : {}),
    };
  }

  /** Documents the assistant hasn't read yet and that can give values or still need a kind. */
  toRead(): VaultDocument[] {
    return this.activeDocuments().filter(
      (d) => d.parse.method === 'none' && (!d.kind || documentFields(d.kind).length > 0),
    );
  }

  /**
   * Values read from documents that still need the user's OK. Suggested answers wait in their
   * questions instead, and last year's figures are only compared, never confirmed.
   */
  toConfirm(): Fact[] {
    return this.countedFacts().filter((f) => f.status === 'extracted' && !isPriorOrProfile(f));
  }

  /** Whether the user ticked this value as entered on the official form (and it hasn't changed). */
  isEntered(fact: Fact): boolean {
    const def = this.keys[fact.key];
    if (!def || !fact.source.docId) return false;
    const typed = formValue(def, fact.value) ?? JSON.stringify(fact.value);
    return (
      this.#entered.entered[
        enteredSlot(fact.source.docId, fact.key, fact.person, fact.instance)
      ] === typed
    );
  }

  /** A question in the user's language; `snap`: the snapshot already taken, when there is one. */
  render(slot: Slot, lang: Lang, snap: Snapshot = this.snapshot()): RenderedQuestion {
    return this.engine.render(slot, snap, lang);
  }

  /** Stores an answer. Returns the fact and the documents the answer newly asks for. */
  async answer(
    slotId: string,
    value: unknown,
    via: Via,
  ): Promise<{ fact: Fact; added: Requirement[] }> {
    return this.#write(async () => {
      this.#usable();
      const before = new Set(this.requirements().map((r) => r.id));
      const fact = this.engine.answer(this.ledger, slotId, value, { method: 'user', via });
      await this.vault.saveLedger(this.ledger);
      await this.#importBarcodes(this.#documents.filter((d) => d.parse.method === BARCODE_PENDING));
      if (this.#prefs.skipped.includes(slotId)) {
        this.#prefs.skipped = this.#prefs.skipped.filter((id) => id !== slotId);
        await this.#savePrefs();
      }
      this.record(via === 'chat' ? 'claude' : 'you', 'answer', slotId);
      return { fact, added: this.requirements().filter((r) => !before.has(r.id)) };
    });
  }

  async skip(slotId: string): Promise<void> {
    return this.#write(async () => {
      if (!this.snapshot().slots.some((s) => s.id === slotId)) {
        throw new WorkspaceError(`Question ${slotId} doesn't apply now.`);
      }
      if (!this.#prefs.skipped.includes(slotId)) this.#prefs.skipped.push(slotId);
      await this.#savePrefs();
      this.record('you', 'skip');
    });
  }

  async waive(requirementId: string, waived = true): Promise<void> {
    return this.#write(async () => {
      const req = this.requirements().find((r) => r.id === requirementId);
      if (!req?.optional) throw new WorkspaceError('Only optional documents can be skipped.');
      this.#prefs.waived = this.#prefs.waived.filter((id) => id !== requirementId);
      if (waived) this.#prefs.waived.push(requirementId);
      await this.#savePrefs();
    });
  }

  async addDocument(
    bytes: Uint8Array,
    filename: string,
    via: Via,
  ): Promise<{ document: VaultDocument; duplicate: boolean }> {
    return this.#write(async () => {
      this.#usable();
      const result = await this.vault.addDocument(bytes, filename, this.#documents);
      if (!result.duplicate) {
        this.#documents.push(result.document);
        await this.vault.saveDocuments(this.#documents);
        await this.#importExports([result.document]);
        await this.#importBarcodes([result.document]);
        await this.#importPrior([result.document]);
        this.record(via === 'chat' ? 'claude' : 'you', 'document', result.document.filename);
      }
      return result;
    });
  }

  /**
   * Picks up files the user put into the tax-year folder directly. `auto`: the folder watch
   * (./folder-watch.ts) sorting them as they land; what it finds is said in the activity only when
   * there is something, and the assistant hears of it with its next look at the folder (ingest_vault).
   */
  async scan(by: ActivityEntry['by'], opts: { auto?: boolean } = {}): Promise<VaultDocument[]> {
    return this.#write(async () => {
      const found = await this.vault.scan(this.#documents);
      if (found.length) {
        this.#documents.push(...found);
        await this.vault.saveDocuments(this.#documents);
        await this.#importExports(found);
        await this.#importBarcodes(found);
        await this.#importPrior(found);
      }
      if (opts.auto) {
        this.#landed.push(...found.map((d) => d.id));
        if (found.length) this.record(by, 'scan', String(found.length));
        return found;
      }
      // Claude looking at the folder: the files the watch already sorted are new to Claude too.
      const landed = by === 'claude' ? this.#takeLanded() : [];
      this.record(by, 'scan', String(landed.length + found.length));
      return [...landed, ...found];
    });
  }

  /** Makes the year's folder if it isn't there yet, for the user to open it and add files. */
  async ensureFolder(): Promise<void> {
    return this.#write(async () => {
      this.#usable();
      await this.vault.ensure();
    });
  }

  /** The documents the watch sorted since the assistant last looked at the folder, once. */
  #takeLanded(): VaultDocument[] {
    const ids = new Set(this.#landed);
    this.#landed = [];
    return this.activeDocuments().filter((d) => ids.has(d.id));
  }

  /** The user says what a document is (and whose, in a couple). */
  async setDocumentKind(id: string, kind: DocumentKind, person?: Owner): Promise<VaultDocument> {
    return this.#write(async () => {
      if (!DOCUMENT_KINDS.includes(kind)) throw new WorkspaceError(`Unknown kind ${String(kind)}`);
      const doc = this.#documents.find((d) => d.id === id);
      if (!doc) throw new WorkspaceError('No such document.');
      const people = this.snapshot().people;
      if (person !== undefined && person !== 'household' && !people.includes(person)) {
        throw new WorkspaceError(`No ${person} in this household.`);
      }
      const wasExport = doc.kind === 'broker_export';
      // A certificate read from its barcode that the user says is something else: read otherwise.
      if (doc.parse.method === BARCODE_PENDING && doc.kind !== kind) {
        doc.parse = { method: 'none', ok: false, warnings: [] };
      }
      doc.kind = kind;
      doc.kindSource = 'user';
      // 'household' = the whole household, e.g. one family statement for both partners.
      if (person) doc.person = person;
      else delete doc.person;
      await this.vault.saveDocuments(this.#documents);
      if (wasExport || kind === 'broker_export') await this.#syncSecurities();
      if (doc.parse.method === BARCODE_PENDING) await this.#importBarcodes([doc]);
      // The user says it is last year's declaration: read it, if Taxpresso hasn't yet.
      if (kind === 'prior_declaration' && doc.parse.method !== PRIOR_METHOD) {
        await this.#importPrior([doc], true);
      }
      this.record('you', 'kind', kind);
      return doc;
    });
  }

  /**
   * The household from the questionnaire's answers and the planning inputs alone: what the user
   * gave. The plans run on planHousehold(), which puts this year's documents on top.
   */
  planInput(): HouseholdInput {
    const snap = this.snapshot();
    const answer = (key: string) => snap.answers.get(`${key}|household`);
    const money = (key: PlanKey, person: 'p1' | 'p2') => {
      const v = this.ledger.get(key, person)?.value;
      return typeof v === 'number' && v > 0 ? v : undefined;
    };
    const custody = answer('profile.children_custody');
    const commune = answer('profile.commune');
    const canton = this.canton().canton;
    if (canton?.plan) return this.#cantonPlanInput(canton, canton.plan);
    // What the ledger knows besides salaries and the plans' own deductions, so the plans run on
    // the real tax (premiums, childcare, donations, the état des titres).
    const known = engineInputFromFacts(
      this.engine.taxYear,
      [...this.countedFacts(), ...this.assumedFacts()],
      this.activeDocuments(),
    ).input;
    // No tax without the canton, nor for a year of arrival or departure whose day isn't known yet.
    const noTax: HouseholdNoTax | undefined = !canton
      ? this.outsideCantons()
        ? 'canton_not_offered_no_tax'
        : 'canton_unknown_no_tax'
      : movedKind(answer('profile.moved')) && !known?.period
        ? 'day_unknown_no_tax'
        : undefined;
    return {
      ...(this.engine.taxYear === 2025 || this.engine.taxYear === 2026
        ? { taxYear: this.engine.taxYear }
        : {}),
      ...(noTax ? { noTax } : {}),
      ...(answer('profile.civil_status') === undefined ? { householdAssumed: true } : {}),
      ...(known
        ? {
            known: {
              ...(known.household ? { household: known.household } : {}),
              ...(known.wealthItems ? { wealthItems: known.wealthItems } : {}),
              ...(known.childSupport ? { childSupport: known.childSupport } : {}),
              ...(known.ifdParentalScale !== undefined
                ? { ifdParentalScale: known.ifdParentalScale }
                : {}),
              ...(known.abroad ? { abroad: known.abroad } : {}),
              ...(known.property ? { property: known.property } : {}),
              ...(known.period ? { period: known.period } : {}),
            },
          }
        : {}),
      couple: snap.people.length > 1,
      children: Number(answer('profile.children_count') ?? 0),
      ...(custody ? { custody: custody as HouseholdInput['custody'] & string } : {}),
      ...(commune ? { commune: commune as CommuneSlug } : {}),
      people: snap.people.map((p) => {
        const person = p as 'p1' | 'p2';
        const gross = money('plan.gross_salary', person);
        const net = money('plan.net_salary', person);
        // Self-employed (Geneva, annexe B): the year's expected profit counts for the 3a room.
        const sources = snap.answers.get(`profile.income_sources|${person}`);
        const self = Array.isArray(sources) && sources.includes('self_employment');
        const salaried = Array.isArray(sources) && sources.includes('salary');
        // The year's accounts once they are read, or else the profit the user gave in the chat.
        const business = self
          ? (profitOf(known?.people, person) ?? money('plan.business_profit', person))
          : undefined;
        const fund = this.ledger.get('plan.has_pension_fund', person)?.value;
        // Where the salary is earned, as the tax reads it (rules-ge, engineInputFromFacts).
        const work = known?.people.find((x) => x.id === person)?.employments?.[0]?.workCommune;
        return {
          person,
          ...(gross !== undefined ? { grossCentimes: gross } : {}),
          ...(net !== undefined ? { netCentimes: net } : {}),
          ...(business !== undefined ? { businessCentimes: business } : {}),
          ...(work ? { workCommune: work } : {}),
          // Most employees have one, the self-employed without a salary usually not; the user can
          // say otherwise.
          hasPensionFund: self && !salaried ? fund === true : fund !== false,
          paidCentimes: money('plan.pillar3a_paid', person) ?? 0,
        };
      }),
    };
  }

  /**
   * The household as the plans see it, for a canton other than Geneva: its commune and the shared
   * reading of the ledger, with the canton's own part (./cantons.ts, the canton's plan).
   */
  #cantonPlanInput(canton: CantonEntry, plan: CantonPlan): HouseholdInput {
    const snap = this.snapshot();
    const answer = (key: string) => snap.answers.get(`${key}|household`);
    const ctx = this.ledgerContext(this.#planFacts());
    const taxYear = ctx.taxYear;
    const commune = canton.communeOf?.(answer('profile.commune'), taxYear);
    const known = canton.household?.(ctx).input;
    const custody = answer('profile.children_custody');
    // A year of arrival or departure: at the real rate where the canton's rules have it, once its
    // day is known; otherwise no saving, never a whole year's.
    const moved = movedKind(answer('profile.moved'));
    const period =
      moved && canton.rules.partYear
        ? (known?.period ??
          periodFromFacts(
            taxYear,
            ctx.facts,
            ctx.documents,
            ctx.people.map((id) => ({ id })),
          ).period)
        : undefined;
    const noTax: HouseholdNoTax | undefined =
      !moved || period
        ? undefined
        : canton.rules.partYear
          ? 'day_unknown_no_tax'
          : 'part_year_no_tax';
    return {
      canton: canton.code,
      ...(noTax ? { noTax } : {}),
      ...(answer('profile.civil_status') === undefined ? { householdAssumed: true } : {}),
      ...(taxYear === 2025 || taxYear === 2026 ? { taxYear } : {}),
      other: {
        plan,
        ...(commune !== undefined ? { commune } : {}),
        ...(known || period
          ? {
              known: {
                ...(known?.household ? { household: known.household } : {}),
                ...(known?.movable ? { movable: known.movable } : {}),
                ...(known?.childSupport ? { childSupport: known.childSupport } : {}),
                ...(known?.ifdParentalScale !== undefined
                  ? { ifdParentalScale: known.ifdParentalScale }
                  : {}),
                ...(known?.cantonal ? { cantonal: known.cantonal } : {}),
                ...(known?.home ? { home: known.home } : {}),
                ...(period ? { period } : {}),
              },
            }
          : {}),
      },
      couple: snap.people.length > 1,
      children: Number(answer('profile.children_count') ?? 0),
      ...(custody ? { custody: custody as HouseholdInput['custody'] & string } : {}),
      people: ctx.people.map((person) => {
        const gross = this.#planMoney('plan.gross_salary', person);
        const net = this.#planMoney('plan.net_salary', person);
        // Self-employed, where the canton's rules read a business: its profit from the year's
        // accounts once they are read, or else the one the user gave in the chat; outside the simple
        // case, why (then no plan shows a saving).
        const sources = readsBusiness(canton) ? (this.incomeSources(person) ?? []) : [];
        const self = sources.includes('self_employment');
        const refused = known?.people.find((x) => x.id === person)?.business?.refused;
        const business =
          self && !refused
            ? (profitOf(
                known?.people,
                person,
                canton.rules.business?.lossesLower3a !== undefined,
              ) ?? this.#planMoney('plan.business_profit', person))
            : undefined;
        const fund = this.ledger.get('plan.has_pension_fund', person)?.value;
        return {
          person,
          ...(gross !== undefined ? { grossCentimes: gross } : {}),
          ...(net !== undefined ? { netCentimes: net } : {}),
          ...(business !== undefined ? { businessCentimes: business } : {}),
          ...(refused ? { businessRefused: refused } : {}),
          // As in Geneva: most employees have one, the self-employed without a salary usually not.
          hasPensionFund: self && !sources.includes('salary') ? fund === true : fund !== false,
          paidCentimes: this.#planMoney('plan.pillar3a_paid', person) ?? 0,
        };
      }),
    };
  }

  #planMoney(key: PlanKey, person: 'p1' | 'p2'): number | undefined {
    const v = this.ledger.get(key, person)?.value;
    return typeof v === 'number' && v > 0 ? v : undefined;
  }

  /**
   * A money value read from this year's documents, summed per person (one per certificate or
   * attestation), and whether any of it still waits for the user's OK.
   */
  documentMoney(
    key: string,
    person: 'p1' | 'p2',
  ): { centimes: number; unconfirmed: boolean } | undefined {
    const otherYear = new Set(
      this.activeDocuments()
        .filter((d) => d.taxYear !== undefined && d.taxYear !== this.engine.taxYear)
        .map((d) => d.id),
    );
    const facts = this.countedFacts().filter(
      (f) =>
        f.key === key &&
        f.person === person &&
        f.source.docId !== undefined &&
        !otherYear.has(f.source.docId) &&
        typeof f.value === 'number',
    );
    if (!facts.length) return undefined;
    return {
      centimes: facts.reduce((sum, f) => sum + (f.value as number), 0),
      unconfirmed: facts.some((f) => f.status === 'extracted'),
    };
  }

  /**
   * The household every plan runs on (the 3a room, the buy-in, the 3a catch-up, TOU and the total
   * of "Pay less"): the planning inputs, with this year's documents where they exist. The salary
   * certificate's net salary and what the 3a attestations say was paid replace the figures the
   * user gave, as they do in the tax itself.
   */
  planHousehold(): PlanHousehold {
    return this.memo('plan.household', '', () => {
      const base = this.planInput();
      let unconfirmed = false;
      const paidFromDocuments: ('p1' | 'p2')[] = [];
      const people = base.people.map((p) => {
        const net = this.documentMoney('salary.net', p.person);
        const paid = this.documentMoney('pillar3a.paid', p.person);
        unconfirmed ||= Boolean(net?.unconfirmed || paid?.unconfirmed);
        if (paid) paidFromDocuments.push(p.person);
        // Whether they may pay into 3a, and their pension fund (./pillar3a-right.ts).
        const sources = this.incomeSources(p.person);
        const fund = this.ledger.get('plan.has_pension_fund', p.person)?.value;
        const gross = this.documentMoney('salary.gross', p.person)?.centimes ?? p.grossCentimes;
        const right = pillar3aRight({
          canton: this.canton().canton?.code,
          sources,
          fund: typeof fund === 'boolean' ? fund : undefined,
          contributes: (this.documentMoney('salary.lpp_ordinary', p.person)?.centimes ?? 0) > 0,
          grossCentimes: gross,
          earns: Boolean(net ?? gross ?? p.netCentimes ?? p.businessCentimes),
          partYear: movedKind(this.snapshot().answers.get('profile.moved|household')) !== undefined,
          statusUnclear: hasOfficialStatus(this.snapshot().answers),
        });
        return {
          ...p,
          ...right,
          ...(net ? { netCentimes: net.centimes } : {}),
          ...(paid ? { paidCentimes: paid.centimes } : {}),
        };
      });
      return { h: { ...base, people }, unconfirmed, paidFromDocuments };
    });
  }

  /** The answer to the income question for one person; undefined while it isn't answered. */
  incomeSources(person: 'p1' | 'p2'): readonly string[] | undefined {
    const v = this.snapshot().answers.get(`profile.income_sources|${person}`);
    return Array.isArray(v) ? v : undefined;
  }

  /** Pillar 3a before 31 December: the room and what it saves, on the plans' household. */
  plan(): Pillar3aResult {
    return this.memo('plan', '', () => pillar3aPlan(this.planHousehold().h));
  }

  /**
   * Saves one planning input. Money in CHF from the user, stored as centimes; 0 clears a salary.
   * Yes/no and choices (the source-tax tariff) are stored as the user said them.
   */
  async setPlan(
    person: string,
    key: PlanKey,
    value: number | boolean | string,
    via: Via,
  ): Promise<void> {
    return this.#write(async () => {
      this.#usable();
      if (!PLAN_KEYS.includes(key)) throw new WorkspaceError(`Not a planning value: ${key}`);
      // A plan before 31 December can't be acted on once the year is over; an earlier year takes its
      // documents' figures, nothing rough.
      if (
        (this.yearOver() && BEFORE_YEAR_END.includes(key)) ||
        (!this.takesRoughIncome() && !RETURN_ESTIMATES.includes(key))
      ) {
        throw new WorkspaceError(yearOverPlans(this.taxYear, this.today()));
      }
      const def = this.keys[key];
      // A business's profit and taxation at source only where Taxpresso has the canton's rules:
      // another canton's keys don't have them.
      if (!def) throw new WorkspaceError(`Not a planning value in this canton: ${key}`);
      const owner: Owner = def.perPerson ? (person as 'p1' | 'p2') : 'household';
      if (def.perPerson && !this.snapshot().people.includes(person as 'p1' | 'p2')) {
        throw new WorkspaceError(`No ${person} in this household.`);
      }
      const isMoney = def.type === 'money';
      const isNumber = isMoney || def.type === 'integer';
      const expected = isNumber ? 'number' : def.type === 'boolean' ? 'boolean' : 'string';
      if (typeof value !== expected) throw new WorkspaceError('Wrong kind of value.');
      const stored =
        typeof value === 'number' && isMoney
          ? Math.round(value * 100)
          : typeof value === 'string' && key === 'plan.source_tax_tariff'
            ? this.#tariff(value)
            : value;
      try {
        this.ledger.append({
          key,
          person: owner,
          value: stored,
          status: isMoney ? 'estimate' : 'stated',
          source: { method: 'user', via },
        });
      } catch (err) {
        throw new WorkspaceError((err as Error).message);
      }
      await this.vault.saveLedger(this.ledger);
    });
  }

  /**
   * Stores what the assistant read in one document (SPEC.md section 5.5): its details, and each value as
   * "extracted" (Needs your OK) with the page and box it came from. All or nothing: one value that
   * doesn't fit refuses the whole proposal. A value the user already confirmed is never overwritten.
   */
  async proposeExtraction(
    docId: string,
    details: ProposedDetails,
    values: readonly ProposedValue[],
  ): Promise<ExtractionResult> {
    return this.#write(async () => {
      this.#usable();
      const doc = this.#document(docId);
      const people = this.snapshot().people;
      const userSaid = doc.kindSource === 'user';
      if (details.kind && doc.kindSource === 'barcode' && doc.kind && details.kind !== doc.kind) {
        throw new ExtractionError(
          `This document's barcode says it is a ${doc.kind}. Ask the user before reading it as a ${details.kind}; they can change it in the dashboard.`,
        );
      }
      if (details.kind && userSaid && doc.kind && details.kind !== doc.kind) {
        throw new ExtractionError(
          `The user said this document is a ${doc.kind}. Ask them before reading it as a ${details.kind}; they can change it in the dashboard.`,
        );
      }
      if (details.person && details.person !== 'household' && !people.includes(details.person)) {
        throw new ExtractionError(`There is no ${details.person} in this household.`);
      }
      if (details.person && userSaid && doc.person && details.person !== doc.person) {
        throw new ExtractionError(
          `The user said this document is for ${doc.person}, not ${details.person}. Ask them first.`,
        );
      }
      if (
        details.taxYear !== undefined &&
        (!Number.isInteger(details.taxYear) || details.taxYear < 2000 || details.taxYear > 2100)
      ) {
        throw new ExtractionError(`document.taxYear: expected a year such as ${this.taxYear}.`);
      }
      const period = (raw: string | undefined, what: string) => {
        if (raw === undefined) return undefined;
        const parsed = parseDate(raw);
        if (!parsed.ok) throw new ExtractionError(`document.${what}: ${parsed.reason}.`);
        return parsed.value;
      };
      const periodFrom = period(details.periodFrom, 'periodFrom');
      const periodTo = period(details.periodTo, 'periodTo');
      const from = periodFrom ?? doc.periodFrom;
      const to = periodTo ?? doc.periodTo;
      if (from && to && from > to) {
        throw new ExtractionError('document.periodFrom is after document.periodTo.');
      }
      const kind = userSaid && doc.kind ? doc.kind : (details.kind ?? doc.kind);
      if (values.length > 0 && !kind) {
        throw new ExtractionError('Say what kind of document this is (document.kind) first.');
      }
      // An assessment also gives the household answers it prints, as suggestions (C7).
      const allowed: readonly string[] = [
        ...fieldsOf(kind, this.keys),
        ...(kind === 'tax_assessment' ? ASSESSMENT_HOUSEHOLD_KEYS : []),
      ];
      // A household answer the questions don't ask yet (the commune before the canton): later.
      const later: string[] = [];
      const owner = userSaid && doc.person ? doc.person : (details.person ?? doc.person);

      // Check everything before writing anything.
      const seen = new Set<string>();
      const ready: { key: string; person: Owner; value: FactValue; page: number; box?: string }[] =
        [];
      for (const v of values) {
        if (!allowed.includes(v.key)) {
          throw new ExtractionError(
            `${v.key} is not a value of this kind of document (${kind}). Its values: ${allowed.join(', ') || 'none yet'}.`,
          );
        }
        if (
          isHouseholdAnswer(v.key) &&
          (!this.keys[v.key] || !this.engine.file.questions.some((q) => q.key === v.key))
        ) {
          later.push(v.key);
          continue;
        }
        const def = this.keys[v.key];
        if (!def) {
          throw new ExtractionError(
            `${v.key} is not a value Taxpresso reads in this canton yet: tell the user this part of their return isn't supported here.`,
          );
        }
        let person: Owner = 'household';
        if (def.perPerson) {
          const who =
            v.person ??
            (owner && owner !== 'household' ? owner : undefined) ??
            (people.length === 1 ? 'p1' : undefined);
          if (!who) {
            throw new ExtractionError(
              `${v.key}: say whose it is (person p1 or p2, or document.person).`,
            );
          }
          if (!people.includes(who)) {
            throw new ExtractionError(`There is no ${who} in this household.`);
          }
          person = who;
        }
        if (!Number.isInteger(v.page) || v.page < 1) {
          throw new ExtractionError(`${v.key}: give the page it is on (1 for the first page).`);
        }
        if (v.box !== undefined && def.box && normalizeBox(v.box) !== def.box) {
          throw new ExtractionError(
            `${v.key} is box ${def.box} on the form, not ${v.box}. Check which box you read.`,
          );
        }
        const slot = `${v.key}|${person}`;
        if (seen.has(slot)) throw new ExtractionError(`${v.key} is given twice for ${person}.`);
        seen.add(slot);
        const box = def.box ?? v.box?.trim();
        ready.push({
          key: v.key,
          person,
          value: isHouseholdAnswer(v.key)
            ? this.#householdAnswer(v.key, v.value)
            : coerceValue(v.key, def, v.value),
          page: v.page,
          ...(box ? { box } : {}),
        });
      }

      // Details: the user's own choices always win.
      if (details.kind && !(userSaid && doc.kind) && doc.kindSource !== 'barcode') {
        doc.kind = details.kind;
        doc.kindSource = 'claude';
      }
      if (details.person && !(userSaid && doc.person)) doc.person = details.person;
      if (details.taxYear !== undefined) doc.taxYear = details.taxYear;
      if (periodFrom) doc.periodFrom = periodFrom;
      if (periodTo) doc.periodTo = periodTo;
      if (details.issuer?.trim()) doc.issuer = details.issuer.trim().slice(0, 120);
      const pending = doc.parse.method === BARCODE_PENDING;
      // A document read from its barcode stays so; Claude only adds what the barcode lacks.
      if (doc.parse.method !== 'barcode' && !pending) {
        doc.parse = { method: 'claude', ok: true, warnings: [] };
      }

      const result: ExtractionResult = {
        saved: 0,
        unchanged: 0,
        kept: [],
        later,
        document: doc,
      };
      for (const r of ready) {
        if (isHouseholdAnswer(r.key)) {
          // A suggested answer, as from last year's declaration: no instance, so the question
          // shows it; never over the user's own answer.
          const answer = this.ledger.get(r.key, r.person);
          const same = JSON.stringify(answer?.value) === JSON.stringify(r.value);
          if (answer && answer.status !== 'extracted') {
            if (same) result.unchanged++;
            else result.kept.push({ key: r.key, person: r.person, value: answer.value });
            continue;
          }
          if (same && answer?.source.docId === doc.id) {
            result.unchanged++;
            continue;
          }
          this.ledger.append({
            key: r.key,
            person: r.person,
            value: r.value,
            status: 'extracted',
            source: { method: 'claude', docId: doc.id, page: r.page },
          });
          result.saved++;
          continue;
        }
        const current = this.ledger.get(r.key, r.person, doc.id);
        const same =
          current !== undefined && JSON.stringify(current.value) === JSON.stringify(r.value);
        if (current && (current.status === 'stated' || current.status === 'verified')) {
          if (same) result.unchanged++;
          else result.kept.push({ key: r.key, person: r.person, value: current.value });
          continue;
        }
        if (same && current?.source.page === r.page) {
          result.unchanged++;
          continue;
        }
        this.ledger.append({
          key: r.key,
          person: r.person,
          instance: doc.id,
          value: r.value,
          status: 'extracted',
          source: {
            method: 'claude',
            docId: doc.id,
            page: r.page,
            ...(r.box ? { field: r.box } : {}),
          },
        });
        result.saved++;
      }
      await this.vault.saveLedger(this.ledger);
      await this.vault.saveDocuments(this.#documents);
      if (pending) await this.#importBarcodes([doc]);
      this.record('claude', 'extract', doc.filename);
      return result;
    });
  }

  /**
   * The user confirms a value read from a document: it becomes "Confirmed by you". A second tap,
   * or a tap on a value that was confirmed or corrected meanwhile, changes nothing.
   */
  async confirmFact(factId: string, via: Via): Promise<Fact> {
    return this.#write(async () => {
      this.#usable();
      const fact = this.#currentFact(factId);
      if (fact.status !== 'extracted') return fact;
      const confirmed = this.#state(fact, fact.value, via);
      await this.vault.saveLedger(this.ledger);
      this.record(via === 'chat' ? 'claude' : 'you', 'confirm', this.#filename(fact));
      return confirmed;
    });
  }

  /** The user corrects a value read from a document (money as text, as on the document). */
  async editFact(factId: string, raw: unknown, via: Via): Promise<Fact> {
    return this.#write(async () => {
      this.#usable();
      const fact = this.#currentFact(factId);
      const edited = this.#state(fact, this.#coerce(fact.key, raw), via);
      await this.vault.saveLedger(this.ledger);
      this.record(via === 'chat' ? 'claude' : 'you', 'confirm', this.#filename(fact));
      return edited;
    });
  }

  /** A value from a document that the user states in the chat: a confirmation or a correction. */
  async setDocumentValue(
    docId: string,
    key: string,
    person: 'p1' | 'p2' | undefined,
    raw: unknown,
    via: Via,
  ): Promise<Fact> {
    return this.#write(async () => {
      this.#usable();
      const doc = this.#document(docId);
      if (!fieldsOf(doc.kind, this.keys).includes(key)) {
        throw new WorkspaceError(
          `${key} is not a value of this document (${doc.kind ?? 'kind not known yet'}).`,
        );
      }
      const def = this.keys[key]!;
      const people = this.snapshot().people;
      let owner: Owner = 'household';
      if (def.perPerson) {
        const who =
          person ??
          (doc.person && doc.person !== 'household' ? doc.person : undefined) ??
          (people.length === 1 ? 'p1' : undefined);
        if (!who || !people.includes(who)) {
          throw new WorkspaceError(`${key}: say whose it is (p1 or p2).`);
        }
        owner = who;
      }
      const value = this.#coerce(key, raw);
      const current = this.ledger.get(key, owner, doc.id);
      const fact = current
        ? this.#state(current, value, via)
        : this.ledger.append({
            key,
            person: owner,
            instance: doc.id,
            value,
            status: 'stated',
            source: { method: 'user', via, docId: doc.id },
          });
      await this.vault.saveLedger(this.ledger);
      this.record(via === 'chat' ? 'claude' : 'you', 'confirm', doc.filename);
      return fact;
    });
  }

  /** The user confirms every value read from one document, and what the document is. */
  async confirmDocument(docId: string, via: Via): Promise<number> {
    return this.#write(async () => {
      this.#usable();
      const doc = this.#document(docId);
      const pending = this.ledger
        .view()
        .filter((f) => f.source.docId === doc.id && f.status === 'extracted');
      for (const fact of pending) this.#state(fact, fact.value, via);
      if (doc.kind) doc.kindSource = 'user';
      await this.vault.saveLedger(this.ledger);
      await this.vault.saveDocuments(this.#documents);
      this.record(via === 'chat' ? 'claude' : 'you', 'confirm', doc.filename);
      return pending.length;
    });
  }

  /** Settles a "Check this" item with the user's note; an empty note opens it again. */
  async resolveCheck(checkId: string, note: string, via: Via): Promise<Fact> {
    return this.#write(async () => {
      this.#usable();
      if (!this.checks().some((c) => c.id === checkId)) {
        throw new WorkspaceError('There is nothing to check with this id now.');
      }
      const fact = this.ledger.append({
        key: 'check.note',
        person: 'household',
        instance: checkId,
        value: note.trim().slice(0, 500),
        status: 'stated',
        source: { method: 'user', via },
      });
      await this.vault.saveLedger(this.ledger);
      this.record(via === 'chat' ? 'claude' : 'you', 'check');
      return fact;
    });
  }

  /**
   * Another document takes the place of this one: a corrected version, the right year, or the
   * same document counted once. The old file stays in the folder; it just no longer counts.
   */
  async replaceDocument(oldId: string, byId: string): Promise<VaultDocument> {
    return this.#write(async () => {
      const old = this.#document(oldId);
      const by = this.#document(byId);
      if (old.id === by.id) throw new WorkspaceError('A document can’t replace itself.');
      old.replacedBy = by.id;
      if (!by.kind && old.kind) {
        by.kind = old.kind;
        by.kindSource = 'user';
        if (old.person) by.person = old.person;
      }
      await this.vault.saveDocuments(this.#documents);
      this.record('you', 'replace', old.filename);
      return by;
    });
  }

  /**
   * What the user said about the securities list and other wealth (official values, owners,
   * accounts without a document), already checked by holdings.ts. Appended in one write.
   */
  async saveHolding(
    facts: readonly {
      key: string;
      instance: string;
      value: FactValue;
      status: 'stated' | 'estimate';
      note?: string;
    }[],
    via: Via,
  ): Promise<Fact[]> {
    return this.#write(async () => {
      this.#usable();
      const saved = facts.map((f) =>
        this.ledger.append({
          key: f.key,
          person: 'household',
          instance: f.instance,
          value: f.value,
          status: f.status,
          source: { method: 'user', via },
          ...(f.note ? { note: f.note } : {}),
        }),
      );
      if (saved.length) await this.vault.saveLedger(this.ledger);
      this.record(via === 'chat' ? 'claude' : 'you', 'confirm');
      return saved;
    });
  }

  /** The user ticks (or unticks) a value as entered on the official form. Local only. */
  async setEntered(factId: string, entered: boolean): Promise<void> {
    return this.#write(async () => {
      const fact = this.#currentFact(factId);
      const def = this.keys[fact.key]!;
      const slot = enteredSlot(fact.source.docId!, fact.key, fact.person, fact.instance);
      if (entered) {
        this.#entered.entered[slot] = formValue(def, fact.value) ?? JSON.stringify(fact.value);
      } else {
        delete this.#entered.entered[slot];
      }
      await this.vault.writeState('entered.json', this.#entered);
    });
  }

  /** What a copy panel row was when the user ticked it as entered, if they did. */
  formEntered(rowId: string): string | undefined {
    return this.#entered.form?.[rowId];
  }

  /** Ticks a copy panel row with its value as typed, or unticks it (undefined). Local only. */
  async setFormEntered(rowId: string, typed: string | undefined): Promise<void> {
    return this.#write(async () => {
      const form = { ...this.#entered.form };
      if (typed === undefined) delete form[rowId];
      else form[rowId] = typed;
      this.#entered = { ...this.#entered, form };
      await this.vault.writeState('entered.json', this.#entered);
    });
  }

  vaultInfo() {
    const problem = this.vault.problem();
    return {
      path: displayPath(this.vault.dir),
      exists: this.vault.exists(),
      ...(problem ? { problem } : {}),
    };
  }

  /** The securities list for the dashboard, from the ledger, with export warnings. */
  securities(lang: UiLang): SecuritiesView | undefined {
    const s = this.#securities ?? { summary: emptySummary(this.engine.taxYear), unreadable: [] };
    return securitiesView(this.ledger, s.summary, lang, s.unreadable);
  }

  /** Last year's declaration that counts (SPEC.md 5.4), if Taxpresso read one. */
  priorDocument(): VaultDocument | undefined {
    return currentPriorDocument(this.activeDocuments());
  }

  /** The "Last year" card: last year's main figures and the suggestions still waiting. */
  lastYear(lang: UiLang): LastYearView | undefined {
    return lastYearView(this.ledger, this.activeDocuments(), this.engine.taxYear, lang);
  }

  /**
   * New documents that are a previous year's declaration: read them on this computer, then record
   * the one that counts (the latest year) as suggested answers and last year's figures.
   */
  async #importPrior(added: VaultDocument[], force = false): Promise<void> {
    const read = await recognisePriorDeclarations(this.vault, added, this.engine.taxYear, force);
    const current = this.priorDocument();
    const chosen = read.find((r) => r.doc === current);
    if (chosen) {
      const { figures, suggestions, problems } = recordPriorDeclaration(
        this.ledger,
        chosen.doc,
        chosen.decl,
      );
      chosen.doc.parse.warnings.push(...problems);
      if (figures || suggestions) await this.vault.saveLedger(this.ledger);
    }
    if (read.length || force) await this.vault.saveDocuments(this.#documents);
  }

  /** Reads the broker exports in the vault into the securities list; writes nothing. */
  async #readSecurities() {
    const read = await this.#securitiesOf(this.#documents);
    this.#securities = read && {
      summary: read.summary,
      unreadable: read.unreadable.map((d) => d.filename),
    };
    return read;
  }

  async #securitiesOf(documents: VaultDocument[]) {
    try {
      return await readSecurities(this.vault, documents, this.taxYear);
    } catch {
      // A broken export never stops the rest of the return from loading.
      return undefined;
    }
  }

  /** New documents that are broker exports: mark them, then bring the securities list up to date. */
  async #importExports(added: VaultDocument[]): Promise<void> {
    const exports = await recogniseExports(this.vault, added);
    if (exports.length) await this.#syncSecurities();
  }

  /** Re-reads every broker export and appends the facts that changed (append-only ledger). */
  async #syncSecurities(): Promise<void> {
    const read = await this.#readSecurities();
    if (!read) return;
    applyReports(this.#documents, read.summary, read.unreadable);
    const { appended, problems } = recordSecurities(this.ledger, read.summary);
    for (const p of problems) {
      this.#documents.find((d) => d.id === p.docId)?.parse.warnings.push(p.text);
    }
    await this.vault.saveDocuments(this.#documents);
    if (appended.length) await this.vault.saveLedger(this.ledger);
  }

  /**
   * Barcodes first (SPEC.md section 5): reads the barcodes of new documents and of certificates
   * waiting for whose they are, and records what a complete, schema-valid barcode gives.
   */
  async #importBarcodes(docs: readonly VaultDocument[]): Promise<void> {
    let changed = false;
    let facts = false;
    for (const doc of docs) {
      const fresh = doc.parse.method === 'none' && doc.kindSource !== 'export';
      if (!fresh && doc.parse.method !== BARCODE_PENDING) continue;
      // A certificate waiting for whose it is: read again only once that is known.
      if (doc.parse.method === BARCODE_PENDING && !this.#owner(doc)) continue;
      const result = await readDocumentBarcodes(this.vault, doc);
      if (!result) continue;
      const before = JSON.stringify(doc);
      const applied = applyBarcode(this.ledger, this.keys, doc, result, this.#owner(doc));
      if (JSON.stringify(doc) !== before) changed = true;
      if (applied.recorded) facts = true;
    }
    if (changed) await this.vault.saveDocuments(this.#documents);
    if (facts) await this.vault.saveLedger(this.ledger);
  }

  /**
   * Whose a certificate is, when that is certain: the person the user (or the assistant, relaying the
   * user) gave the document, or the only person of a household known to be single. Names on the
   * certificate are not used: the household's names are not asked.
   */
  #owner(doc: VaultDocument): 'p1' | 'p2' | undefined {
    const snap = this.snapshot();
    if ((doc.person === 'p1' || doc.person === 'p2') && snap.people.includes(doc.person)) {
      return doc.person;
    }
    const answered = snap.answers.has('profile.civil_status|household');
    return answered && snap.people.length === 1 ? 'p1' : undefined;
  }

  /** A household answer read from a document, as its question takes it. */
  #householdAnswer(key: string, raw: unknown): FactValue {
    try {
      return this.engine.coerceAnswer(key, raw);
    } catch (err) {
      throw new ExtractionError(`${key}: ${(err as Error).message}`);
    }
  }

  #document(id: string): VaultDocument {
    const doc = this.#documents.find((d) => d.id === id);
    if (!doc) throw new WorkspaceError('No such document. Call list_documents for the ids.');
    if (doc.replacedBy) {
      throw new WorkspaceError(`This document was replaced by ${doc.replacedBy}: use that one.`);
    }
    return doc;
  }

  /**
   * The current value, read from a document that still counts, in the slot of fact `id`. The page
   * may hold an older id of the same value (it was confirmed or corrected meanwhile): that's fine.
   */
  #currentFact(id: string): Fact {
    const any = this.ledger.toJSON().facts.find((f) => f.id === id);
    const current = any && this.ledger.get(any.key, any.person, any.instance);
    const counted = current && this.countedFacts().some((f) => f.id === current.id);
    if (!current || !counted || !current.source.docId || !this.keys[current.key]?.multiple) {
      throw new WorkspaceError('This value is no longer there. Reload the dashboard.');
    }
    return current;
  }

  /** A source-tax tariff as written on a payslip ("A0", "b2n"), as the canton's official code. */
  #tariff(code: string): string {
    try {
      const law = sourceTaxLawOf(this);
      return law ? normalizeCantonTariff(law, code) : normalizeTariff(this.engine.taxYear, code);
    } catch (err) {
      throw new WorkspaceError((err as Error).message);
    }
  }

  #coerce(key: string, raw: unknown): FactValue {
    try {
      return coerceValue(key, this.keys[key]!, raw);
    } catch (err) {
      throw new WorkspaceError((err as Error).message);
    }
  }

  /** Appends the user's value for a fact read from a document, keeping where it came from. */
  #state(fact: Fact, value: FactValue, via: Via): Fact {
    return this.ledger.append({
      key: fact.key,
      person: fact.person,
      ...(fact.instance !== undefined ? { instance: fact.instance } : {}),
      value,
      status: 'stated',
      source: {
        method: 'user',
        via,
        ...(fact.source.docId ? { docId: fact.source.docId } : {}),
        ...(fact.source.page ? { page: fact.source.page } : {}),
        ...(fact.source.field ? { field: fact.source.field } : {}),
      },
    });
  }

  #filename(fact: Fact): string {
    return this.#documents.find((d) => d.id === fact.source.docId)?.filename ?? '';
  }

  #usable(): void {
    const problem = this.vault.problem();
    if (problem) throw new WorkspaceError(problem);
  }

  async #savePrefs(): Promise<void> {
    await this.vault.writeState('questionnaire.json', this.#prefs);
  }

  /**
   * Every change goes through here, one at a time: in this app (the queue) and across apps (the
   * folder's lock). Under the lock, what another app saved is read first, so a change is made on
   * top of it and never instead of it.
   */
  #write<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.#lock.then(async () => {
      const release = await this.vault.lock();
      try {
        // A look that began before the lock was ours may have seen the folder too early.
        await this.#refreshing?.catch(() => undefined);
        await this.#refresh();
        this.#writing = true;
        // While the tax rests on a rough income figure, what it is: noted once, when a document
        // first replaces one of those figures in this change (./pages.ts).
        const rough = this.#rough.tax === undefined ? roughBasis(this) : undefined;
        const result = await fn();
        if (rough && replacedByDocument(this, rough)) {
          this.#rough = { version: 1, tax: rough.total };
          await this.vault.writeState('rough.json', this.#rough);
        }
        return result;
      } catch (err) {
        this.#stale = true;
        throw err;
      } finally {
        this.#writing = false;
        await release();
      }
    });
    this.#lock = run.catch(() => undefined);
    return run;
  }
}

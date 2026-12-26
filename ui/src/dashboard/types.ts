// The /api/state shape (extension/src/api.ts, dashboardState). Kept in step by the API tests.
import type { Language } from './i18n';
import type { EstimateView } from './Estimate';
import type { LastYearView } from './LastYear';
import type { ReviewView } from './Review';
import type { CopyPanelState } from './types-copy';
import type { FinalCheckSource as OfficialSource, FinalCheckState } from './types-final-check';
import type { HoldingsView, SecuritiesView } from './types-holdings';
import type { DocumentsState } from './types-docs';
import type { PlanningState } from './types-planning';
import type { PagesFields } from './state-adapter';

export type QuestionType = 'choice' | 'yesno' | 'number' | 'money' | 'multi' | 'commune' | 'date';
export type Value = string | number | boolean | string[];

export interface OfficialLink {
  url: string;
  label: string;
}

export interface Question {
  id: string;
  questionId: string;
  person: string;
  who?: string;
  type: QuestionType;
  text: string;
  help?: string;
  explain?: string;
  /** An official page on the topic, shown as "Official page" in the explanation. */
  learnMore?: OfficialLink;
  /** A page of the Taxpresso project, such as the vote for the next canton. */
  link?: OfficialLink;
  options?: { value: string; label: string; notSupported: boolean }[];
  none?: string;
  min?: number;
  max?: number;
  /** A date question: the first and last day it takes (YYYY-MM-DD), the tax year. */
  minDate?: string;
  maxDate?: string;
  value?: Value;
  skipped?: boolean;
  /** Read from a document (last year's declaration), not an answer yet: the user confirms it. */
  suggested?: Value;
  suggestedFrom?: { kind?: string; year?: number; page?: number };
  /** Taken from other answers (a return started before the canton question). */
  assumed?: boolean;
}

export interface RequirementView {
  id: string;
  label: string;
  reason: string;
  explain?: string;
  learnMore?: OfficialLink;
  /** Same for every person's copy of one requirement (e.g. health premiums for you and your partner). */
  group: string;
  status: 'missing' | 'satisfied' | 'estimated' | 'waived';
  have: number;
  need: number;
  optional: boolean;
  who?: string;
  /** The kind a document uploaded from this row gets. */
  kind?: string;
  person: string;
}

export interface DocumentView {
  id: string;
  filename: string;
  bytes: number;
  addedAt: string;
  kind?: string;
  kindLabel?: string;
  /** How the kind is known: 'export' or 'pdf_text' when read from the file itself (a broker export, last year's declaration); 'claude' while it is only Claude's reading, not confirmed by the user. */
  kindSource?: string;
  person?: string;
  /** Read from its barcode (verified values); "pending" until the user says whose it is. */
  barcode?: 'read' | 'pending';
  /** What it turned out to be, from the extension (extension/src/pages.ts, documentStatus). */
  status: DocStatus;
}

/**
 * What a file turned out to be: whose a barcode certificate is, still to say; not identified yet;
 * values that need your OK; to read; read on its own from its barcode; or done.
 */
export type DocStatus = 'whose' | 'unknown' | 'confirm' | 'read' | 'barcode' | 'done';

export interface Activity {
  at: string;
  by: 'claude' | 'you';
  what: string;
  detail?: string;
}

/** A tax year that is over (extension/src/planning.ts, yearOverView). */
export interface YearOverView {
  year: number;
  /** The year what is paid today counts for: its plans apply now, one step away once prepared. */
  plansIn: number;
  plansPrepared?: boolean;
  /** What was paid into 3a in the year, per person who paid, in centimes. */
  paid?: { person: 'p1' | 'p2'; centimes: number; fromDocuments: boolean }[];
  paidInYear: string;
  /** Who may have a 3a gap of the year, and the last year it can be made up (OPP 3 art. 7a). */
  catchUp?: { sources: string[]; open: ('p1' | 'p2')[]; until: number };
  tou?: {
    deadline: string;
    passed: boolean;
    source: string;
    decision?: { choice: 'request' | 'decline'; decidedAt: string };
  };
}

/** Simple first (docs/design/simple.md; extension/src/journey.ts): the next step and the stages. */
export type StageId = 'about' | 'documents' | 'tax' | 'save' | 'file';

export interface JourneyVars {
  n?: number;
  /** Centimes. */
  amount?: number;
  /** YYYY-MM-DD. */
  date?: string;
  year?: number;
  /** Centimes: the separate tax on pension capital, never in the total (`amount`). */
  capital?: number;
  /** Leaving this year: `date` is the day they deregister, whichever it is. */
  departure?: true;
}

export interface Journey {
  next: { id: string; stage: StageId | null; vars: JourneyVars };
  /** The stage open by default. */
  stage: StageId;
  stages: { id: StageId; status: string; vars: JourneyVars }[];
  /**
   * Facts that need no decision, each one short sentence in "About you", said once for both of a
   * couple where it is the same. A fact worded by the extension (source_tax, abroad, part_year)
   * carries its sentence in every language; any fact may carry why it holds (behind "Why?"),
   * its sources (behind "Sources": title, where in it, link), and whether it is an estimate.
   */
  about: {
    id: string;
    who?: 'p1' | 'p2' | 'both';
    vars: JourneyVars;
    text?: { en: string; fr: string; de: string; it: string };
    why?: { en: string; fr: string; de: string; it: string };
    source?: string;
    sources?: OfficialSource[];
    estimate?: true;
  }[];
  /** At least one income or wealth figure: only then is there a tax to show. */
  hasFigures: boolean;
  /** An income is in, also while the tax waits for another answer (the commune). */
  incomeGiven?: boolean;
  /** All the plans before 31 December together, or null. */
  savings: {
    /** Net of what TOU costs more, when the saving needs TOU (touCostCentimes). */
    totalCentimes: number;
    cantonalCentimes?: number;
    federalCentimes?: number;
    touCostCentimes?: number;
    parts: ('pillar3a' | 'pillar3a_catchup' | 'lpp_buyin')[];
    onlyWithTou: boolean;
    assumptions: string[];
    sources: string[];
  } | null;
  /** A real TOU choice: the "Decide" card shows. */
  touChoice: boolean;
  /** The documents are in: the File stage opens. */
  documentsIn: boolean;
  /** 31 December of the tax year has passed. */
  yearEnded: boolean;
  /** Tax withheld at source next to the tax (extension/src/journey.ts, AtSource). */
  atSource?: AtSource;
}

export interface AtSource {
  /** Centimes, everyone together. */
  withheldCentimes: number;
  /** Partly estimated from the barème. */
  estimate: boolean;
  /** Every amount withheld is known. */
  complete: boolean;
  /** counts: set against this tax. final: without TOU it is the tax. open: TOU decides. */
  how: 'counts' | 'final' | 'open';
  /** open, and the deadline to ask has passed: only whether it is compulsory is left. */
  passed?: true;
  /** Centimes: the tax less the tax withheld; below 0, back to you. */
  balanceCentimes?: number;
  /** Church tax is in the tax withheld and not in the tax: whoever pays it has more to pay. */
  churchLeftOut?: true;
}

/** Values read from documents, checks and the assessment: ./types-docs.ts. */
export interface State extends DocumentsState, PagesFields {
  /** The next step and the stages (docs/design/simple.md). */
  journey: Journey;
  version: string;
  /** The open tax year: everything on the page is about it. */
  taxYear: number;
  /** The year switch: every tax year Taxpresso prepares (extension/src/years.ts). */
  years: {
    year: number;
    open: boolean;
    over: boolean;
    cantons: { code: string; name: string }[];
  }[];
  /** A year that is over: what replaces the plans before 31 December, or null. */
  yearOver: YearOverView | null;
  /** When the return is due, from the canton's documents; none until the canton is known. */
  filingDeadline?: string;
  /** The canton of the return, once the user said where they lived on 31 December. */
  canton: {
    code:
      | 'GE'
      | 'ZH'
      | 'BE'
      | 'BL'
      | 'VD'
      | 'BS'
      | 'ZG'
      | 'LU'
      | 'SG'
      | 'FR'
      | 'TI'
      | 'AG'
      | 'JU'
      | 'NE'
      | 'VS'
      | 'SO'
      | 'TG';
    name: string;
    from: 'answer' | 'earlier_answers' | 'none';
    because: string[];
  } | null;
  lang: Language;
  csrf: string;
  /** The official documents behind each citation the page shows (./cited.ts). */
  cited?: Record<string, OfficialSource[]>;
  vault: { path: string; exists: boolean; problem?: string };
  people: { id: string; label: string }[];
  progress: { answered: number; total: number };
  question: Question | null;
  chips: string[];
  answers: { id: string; question: string; answer: string; who?: string; assumed?: boolean }[];
  documents: DocumentView[];
  kinds: { value: string; label: string }[];
  requirements: RequirementView[];
  /** The plans before 31 December; null for a year that is over (see yearOver). */
  plan: {
    inputs: {
      person: 'p1' | 'p2';
      gross: number | null;
      net: number | null;
      hasPensionFund: boolean;
      /** Assumed from a low salary, not said by the user. */
      noFundAssumed?: boolean;
      /** What the plan counts as paid this year, in centimes. */
      paid: number;
      /** It comes from this year's 3a attestations: shown as a fact, not typed. */
      paidFromDocuments: boolean;
    }[];
    result: {
      people: {
        person: 'p1' | 'p2';
        capCentimes: number;
        capIsMaximum: boolean;
        paidCentimes: number;
        roomCentimes: number;
        /** No room at all: no earned income in the year, or only benefits (whether they do isn't settled). */
        no3a?: 'no_earned_income' | 'benefits_unclear' | 'status_unclear';
      }[];
      roomCentimes: number;
      saving?: {
        totalCentimes: number;
        cantonalCentimes: number;
        federalCentimes: number;
        /** What a payment smaller than the room saves. */
        smaller?: { paidInCentimes: number; savingCentimes: number }[];
      };
      /** An income is known, but no tax is computed for the household (the tax card says why). */
      notComputed?: unknown[];
      /** Why a saving isn't offered (./types-planning.ts, LppPlan). */
      held?: 'tou_costs_more' | 'tou_open' | 'tax_not_computed' | 'left';
      assumptions: string[];
      sources: string[];
    };
  } | null;
  /**
   * Pension fund buy-in, 3a catch-up and TOU: ./types-planning.ts. For a year that is over, only
   * while TOU is still open (31 March of the next year), without any saving; else null.
   */
  planning: PlanningState | null;
  notSupported: string[];
  /** The values to type into the official declaration, in the form's order (SPEC.md 10.5). */
  copyPanel: CopyPanelState;
  /** The securities list from broker exports, or null when there is none. */
  securities?: SecuritiesView | null;
  /** The tax from the rules engine ("Your estimate"). */
  estimate?: EstimateView;
  /** "Your securities and accounts": the état des titres as computed, or null when empty. */
  holdings?: HoldingsView | null;
  /** Last year's declaration: main figures to compare, or null when there is none. */
  lastYear?: LastYearView | null;
  /** Last year's return, reviewed (extension/src/last-year-review.ts). */
  review?: ReviewView;
  /** "Final check" before filling in the official form (extension/src/final-check.ts). */
  finalCheck?: FinalCheckState;
  notSupportedMessage: string;
  activity: Activity[];
}

/** The state of a year whose plans before 31 December apply: not over (see yearOver). */
export type PlannedState = State & {
  plan: NonNullable<State['plan']>;
  planning: PlanningState;
};

export const isPlanned = (state: State): state is PlannedState =>
  state.plan !== null && state.planning !== null;

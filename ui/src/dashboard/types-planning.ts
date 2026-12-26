// The /api/state `planning` part (extension/src/planning.ts, planningView): pension fund buy-in,
// 3a catch-up and TOU. Kept in step by the API tests.

export interface Estimate {
  cantonalCentimes: number;
  federalCentimes: number;
  totalCentimes: number;
}

export interface LppPlan {
  /** A saving that isn't offered: TOU, which it needs, costs more, or the tax isn't worked out. */
  held?: 'tou_costs_more' | 'tax_not_computed' | 'left';
  people: {
    person: 'p1' | 'p2';
    capacityCentimes?: number;
    amountCentimes?: number;
    overCapacity: boolean;
  }[];
  amountCentimes: number;
  saving?: Estimate;
  problem?: 'over_capacity' | 'no_income' | 'not_computed' | 'no_tax';
  capacityUnknown: boolean;
  assumptions: string[];
  facts: Record<string, string>;
  sources: string[];
}

export interface CatchUpPlan {
  people: {
    person: 'p1' | 'p2';
    status: 'unknown' | 'no_gap' | 'not_allowed' | 'pay_this_year_first' | 'possible';
    gapCentimes?: number;
    isMaximum: boolean;
    catchUpCentimes: number;
  }[];
  catchUpCentimes: number;
  capInYearCentimes: number;
  saving?: Estimate;
  assumptions: string[];
  facts: Record<string, string>;
  sources: string[];
}

/** The ordinary assessment after tax at source by the canton's own name, outside Geneva. */
export interface AssessmentName {
  /** "nachträgliche ordentliche Veranlagung", "taxation ordinaire ultérieure". */
  name: string;
  /** "NOV", "TOU". */
  short: string;
}

type LawText = { en: string; fr: string; de?: string; it?: string };

/** The canton's law on it, in words (extension/src/source-tax-law.ts, lawView). */
export interface LawView extends AssessmentName {
  place: LawText;
  tax: string;
  reasons: Record<'gross' | 'other_income' | 'taxable_wealth' | 'previous_tou', LawText>;
  noAmount: ('other_income' | 'taxable_wealth')[];
  noTable: boolean;
  request: { how: LawText; url: string; label: LawText; source: string };
  compulsory: { how: LawText; source: string };
  notes: { text: LawText; source: string }[];
}

export type TouStatus = 'yes' | 'no' | 'unknown' | 'check';

/**
 * in_place and compulsory are facts (nothing to compare or decide); choice is a real choice;
 * check: possibly compulsory, ask the tax office; unknown: an answer that decides it is missing.
 */
export type TouMode = 'in_place' | 'compulsory' | 'choice' | 'check' | 'unknown';

export interface TouPlan {
  applies: boolean;
  /** Only when it applies. */
  mode?: TouMode;
  compulsory: TouStatus;
  reasons: { id: string; status: TouStatus; source: string }[];
  withheld?: {
    totalCentimes: number;
    people: {
      person: 'p1' | 'p2';
      centimes: number;
      from: 'certificate' | 'stated' | 'tariff';
      tariff?: string;
    }[];
  };
  missingWithheld: ('p1' | 'p2')[];
  ordinary?: Estimate;
  differenceCentimes?: number;
  problem?: 'mixed_couple' | 'no_income' | 'benefits_unknown' | 'income_not_counted';
  deadline: string;
  deadlinePassed: boolean;
  thresholds: {
    grossCentimes: number;
    /** Geneva's; another canton's amounts are in its law's words (LawView.reasons). */
    otherIncomeCentimes?: number;
    wealthFree?: { single: number; coupleOrSingleParent: number; perDependant: number };
  };
  assumptions: string[];
  facts: Record<string, string>;
  sources: string[];
  decision?: {
    optimizationId: string;
    choice: 'request' | 'decline';
    decidedAt: string;
    deltaCentimes: number;
    via: 'chat' | 'dashboard';
  };
}

export interface PlanningState {
  inputs: {
    person: 'p1' | 'p2';
    lppCapacity: number | null;
    lppAmount: number | null;
    paid2025: number | null;
    withheld: number | null;
    tariff: string | null;
    taxedAtSource: boolean;
  }[];
  otherIncome: boolean | null;
  taxableWealth: boolean | null;
  tariffs: string[];
  lpp: LppPlan;
  catchUp: CatchUpPlan;
  tou: TouPlan;
  /** Taxed at source without TOU: 3a and buy-ins lower the tax only with TOU. */
  needsTou: boolean;
  /**
   * TOU a condition: tax at source minus ordinary tax (above 0, TOU gives back), with what
   * is paid already and with everything paid in; costsMore: no saving to offer.
   */
  touNet?: { paidCentimes: number; allCentimes: number; costsMore: boolean };
  /** The canton's own names, cases and way to ask, outside Geneva. */
  law?: LawView;
}

export type PlanningField =
  | 'lppCapacity'
  | 'lppAmount'
  | 'paid2025'
  | 'withheld'
  | 'tariff'
  | 'otherIncome'
  | 'taxableWealth';

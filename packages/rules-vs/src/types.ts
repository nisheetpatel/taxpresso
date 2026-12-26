// The Valais engine's input and result. Money is integer centimes everywhere. Field names follow the
// household input of packages/rules-ch (core/types.ts, HouseholdInput) wherever the concept is the
// same, so one ledger mapping can feed every canton (docs/design/cantons.md, section 2). Items carry
// the code of the Valais return (./rubrics.ts) and the person; deductions are negative, income and
// assets positive.
import type {
  Amount,
  BusinessInput,
  CommuteMode,
  EnginePerson,
  HomeResult,
  IfdResult,
  LimitApplied,
  Line,
  OwnHomeInput,
  PartYearRates,
  Text,
} from '@taxpresso/rules-ch';
import type { VsTaxYear } from './params.js';

export type {
  Amount,
  CommuteMode,
  EnginePerson,
  LimitApplied,
  Line,
  Text,
} from '@taxpresso/rules-ch';

/** Whose an item is: the taxpayer (p1), the spouse or registered partner (p2), or the household. */
export type ItemPerson = EnginePerson | 'household';

/** Whose accounts and securities: a person, the household, or a minor child (declared with the parents). */
export type MovableOwner = ItemPerson | `child${number}`;

/** One salary certificate (certificat de salaire). */
export interface EmploymentInput {
  id?: string;
  /** Box 8, gross salary. */
  gross: Amount;
  /** Box 9, AVS/AI/APG/AC/AANP contributions. */
  socialContributions?: Amount;
  /** Box 10.1, ordinary pension fund contributions. */
  pensionFund?: Amount;
  /** Box 10.2, pension fund buy-ins taken from the salary: box 11 is after them. */
  pensionBuyIn?: Amount;
  /** Box G: canteen or meal vouchers, so meals count at half the rate. */
  canteen?: boolean;
  /** Box F: transport to work provided, so no travel costs. */
  freeTransport?: boolean;
  /** A side job (gain accessoire, 420). */
  side?: boolean;
}

export interface PersonInput {
  id: EnginePerson;
  employments?: readonly EmploymentInput[];
  /** 720: daily allowances (sickness, accident, maternity, military service) not on a certificate. */
  replacementIncome?: Amount;
  /** 320: unemployment benefits. */
  unemploymentBenefits?: Amount;
  /** One sole proprietorship's year: 100, 110, 120, 220, 3020 and 3600 (./business.ts). */
  business?: BusinessInput;
  /** Its rough profit, while the accounts aren't in. */
  selfEmploymentProfit?: Amount;
  /** 600: AVS and AI pensions. */
  pensionAvs?: Amount;
  /** 610: pensions of the pension fund and of pillar 3a. */
  pensionOccupational?: Amount;
  /** 610: life annuities (their taxable part) and other pensions. */
  pensionOther?: Amount;
  /** 1410: alimony received for oneself. */
  alimonyReceived?: Amount;
  /** 2210 or 2220: paid into pillar 3a in the year. */
  pillar3a?: Amount;
  /** 2210 or 2220: pillar 3a catch-up payment (from tax year 2026). */
  pillar3aCatchUp?: Amount;
  /** 2100: pension fund buy-ins paid directly, besides box 10.2. */
  pensionBuyIn?: Amount;
  /** Member of a pension fund. Default: when a certificate shows box 10.1 or 10.2. */
  hasPensionFund?: boolean;
  /** Annex 5, 1: what public transport to work cost in the year (or would have cost). */
  commuteCost?: Amount;
  /** Annex 5, 1: how the person got to work. */
  commuteMode?: CommuteMode;
  /** Annex 5, 2: working days with lunch away from home. */
  mealDays?: number;
  mealFacts?: readonly string[];
  /** Annex 5, 5: other actual professional costs, instead of the flat amount. */
  otherProfessionalCosts?: Amount;
  /** 2581: professional training paid. */
  trainingCosts?: Amount;
  /**
   * Has reached the AVS reference age by the end of the year: opens the deduction for those who go
   * on working (2566) and the one of AVS pensioners living alone (LF art. 32 al. 3 let. d).
   */
  referenceAge?: boolean;
}

/** A child's age at the end of the year, as the child deduction reads it (LF art. 31 al. 1 let. b). */
export type ChildBand = 'under6' | 'from6' | 'from16';

export interface ChildInput {
  /**
   * 'full': the child counts in full for you. 'shared': joint parental authority with a parent you
   * are not taxed with; who counts the child depends on child support.
   */
  custody: 'full' | 'shared';
  /** Lives in your household. Default true. */
  livesWithYou?: boolean;
  /** The age band of the child deduction (2510). Not given: the tax is not computed. */
  band?: ChildBand;
  /** Under 14, for childcare. Default true when childcare is given. */
  under14?: boolean;
  /** 2512: childcare by others paid for this child. */
  childcare?: Amount;
}

/** The two churches recognised in Valais (LREE art. 3), or neither. */
export type Confession = 'catholic' | 'reformed' | 'none';

export interface VsEngineInput {
  taxYear: VsTaxYear;
  /** Commune of residence on 31 December, by its federal number. */
  commune: number;
  /** Registered partners are 'married'; separated spouses are taxed apart, like 'single'. */
  civilStatus: 'single' | 'married' | 'separated' | 'divorced' | 'widowed';
  people: readonly PersonInput[];
  children?: readonly ChildInput[];
  /**
   * A parent not taxed with the other parent, joint parental authority: child support for the
   * children. 'receives': they count in full here; 'pays': they count for the other parent; 'none':
   * the child deduction is shared half and half (LF art. 31 al. 1 let. b ch. 7).
   */
  childSupport?: 'receives' | 'pays' | 'none';
  /**
   * The federal parental scale for a parent sharing custody without child support: true when this
   * parent earns more (ch-na-circulaire-30-epoux-famille p. 24). Unknown, the federal tax is not
   * computed.
   */
  ifdParentalScale?: boolean;
  /**
   * Someone not married: alone (with or without children), with a partner as a couple (union libre),
   * or with others (parents, a flat share). A couple living together without being married has
   * neither the tax cut nor the modest income deduction (LF art. 32 al. 3 let. c), and half the
   * wealth deduction each (art. 59 al. 1 let. a bis).
   */
  living?: 'alone' | 'partner' | 'others';
  /**
   * Each adult's church on 31 December: asked only in the few communes that levy a church tax
   * (./communes.ts, `catholic`). Not given there: the tax is computed without it, and says so.
   */
  church?: { p1?: Confession; p2?: Confession };
  /**
   * 2512a: you look after your children under 14 yourself, within the work rate the guide sets (one
   * parent at most 80 %, a couple at most 160 % together).
   */
  ownChildcare?: boolean;
  household?: {
    /** 2512: childcare paid for the household as a whole, when not given per child. */
    childcare?: Amount;
    /** 2560: health insurance premiums paid for the household. */
    healthPremiums?: Amount;
    /** 2560: private accident insurance premiums. */
    accidentPremiums?: Amount;
    /** Health insurance subsidy received: the premiums count net of it. */
    healthSubsidy?: Amount;
    /** 2560: life insurance premiums. */
    lifeInsurancePremiums?: Amount;
    /** 2560: interest on savings. */
    savingsInterest?: Amount;
    /** 1420: child support received for minor children. */
    childSupportReceived?: Amount;
    /** 1500: other taxable income, as given. */
    otherIncome?: Amount;
    /** 2565 a: illness and accident costs left to pay. */
    medicalCosts?: Amount;
    /** 2570 a: donations to tax-exempt bodies. */
    donations?: Amount;
    /** 2570 b: payments to political parties. */
    politicalParty?: Amount;
    /** 2531: alimony paid to a former spouse. */
    alimonyPaid?: Amount;
    /** 2531: child support paid for minor children. */
    childSupportPaid?: Amount;
    /** 1720: private debt interest paid. */
    debtInterest?: Amount;
    /** 3800: private debts on 31 December. */
    debts?: Amount;
    /** 1800: actual costs of keeping securities. */
    bankFees?: Amount;
    /** 3300: cash, gold and other precious metals. */
    cash?: Amount;
    /** 3400: life insurance, surrender value. */
    lifeInsuranceValue?: Amount;
    /** 3300: vehicles, market value. */
    vehicles?: Amount;
    /** 3300: other assets (boats, collections...), at market value. */
    otherAssets?: Amount;
  };
  /**
   * 3200 and 1210, accounts and securities (annex 3): value on 31 December and gross income. A minor
   * child's are declared with the parents (vs-2025-guide-declaration p. 11).
   */
  movable?: readonly { owner: MovableOwner; value?: Amount; income?: Amount }[];
  /** The home its owners live in (./home.ts): 1110 and 2920. */
  home?: OwnHomeInput;
}

export interface Item extends Line {
  /** The line's code on the Valais return (./rubrics.ts). */
  code: string;
  person: ItemPerson;
}

/** Just the amount of an item, as an assessment or a filled-in return shows it. */
export interface ItemAmount {
  code: string;
  person: ItemPerson;
  amount: number;
}

export interface CommuneRef {
  bfs: number;
  name: string;
  /** The commune's coefficient, in hundredths of a percent (110 % -> 11000). */
  rate: number;
  /** The indexation of its income scale in percent. */
  index: number;
}

/** What the family gives in the tax itself (LF art. 31a, 32 al. 3, 178 al. 3). */
export interface TaxFamily {
  /** The tax cut (abattement): in full, half (shared custody without child support), or none. */
  cut: 'full' | 'half' | 'none';
  /** Children for the CHF 300 off the canton's tax: 1 each, 0.5 for one shared half and half. */
  childUnits: number;
}

/** The cantonal and communal tax (impôts cantonal et communal), named `icc` as in every canton. */
export interface VsIccResult {
  items: Item[];
  /** 1600, Total des revenus. */
  grossIncome: Line;
  /** 2300, Total des déductions (1710 to 2220). */
  totalDeductions: Line;
  /** 2400, Revenu net. */
  netIncome: Line;
  /** 2600, Revenu net imposable: 2400 less the personal deductions (2510 to 2590). */
  netTaxableIncome: Line;
  /**
   * The income the two scales take: 2600 less the deductions the tax office works out itself, for a
   * modest income and for an AVS pensioner living alone (LF art. 32 al. 3 let. b and d).
   */
  taxableIncome: Line;
  /** Annex 5 line by line, each person's professional costs as their 1910 or 1920 adds them up. */
  professional: Item[];
  wealth: {
    items: Item[];
    /** 3500, Total des actifs. */
    grossWealth: Line;
    /** 4100, Fortune nette imposable: 3500 less the debts and the wealth deduction. */
    taxableWealth: Line;
  };
  taxes: {
    /** The canton's scale on the taxable income (LF art. 32). */
    cantonalBase: Line;
    /** The canton's income tax, after the cut, CHF 300 per child, and CHF 10 at least. */
    cantonalIncome: Line;
    /** The communes' scale, indexed as the commune's, times its coefficient (LF art. 178). */
    communalBase: Line;
    /** The commune's income tax, after the cut. */
    communalIncome: Line;
    cantonalWealth: Line;
    communalWealth: Line;
    /** The commune's church tax (impôt de culte), where it levies one and you are a member. */
    churchIncome?: Line;
    churchWealth?: Line;
    /** The communal personal tax (impôt personnel). */
    personal: Line;
    total: Line;
  };
}

/**
 * The federal direct tax the authority derives from the same return (./ifd.ts): the return's income
 * lines, the federal deductions on the same lines (annex 5's for the professional costs).
 */
export interface VsIfdResult extends IfdResult {
  items: Item[];
  /** The deductions before the illness costs, federal amounts. */
  totalDeductions: Line;
  /** The income after them: the base of the illness costs' 5 %. */
  netIncome: Line;
  /** After the illness costs: the base of the donations' 20 %. */
  netIncome2: Line;
}

export interface VsTaxResult {
  canton: 'VS';
  taxYear: VsTaxYear;
  commune: CommuneRef;
  icc: VsIccResult | null;
  ifd: VsIfdResult | null;
  /** The cantonal and communal tax with the personal tax and the federal tax, when both are computed. */
  total: number | null;
  estimates: { id: string; what: Text }[];
  needsOk: number;
  complete: boolean;
  incomplete: Text[];
  /** The home its owners live in: its lines in each tax (packages/rules-ch, homeReturn). */
  home?: HomeResult;
  /** Why that home isn't prepared, when it is outside the simple case: also in `unsupported`. */
  homeRefused?: Text[];
  assumptions: Text[];
  notCounted: Text[];
  unsupported: Text[];
  unverifiedRules: Text[];
  /** Every cap, threshold, minimum or flat-or-actual choice a rule applied, in both taxes. */
  limits: LimitApplied[];
  /** Part of the year only: the period and the income for the rate (./part-year.ts). */
  partYear?: PartYearRates;
}

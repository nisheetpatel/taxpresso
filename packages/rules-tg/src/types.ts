// The Thurgau engine's input and result. Money is integer centimes everywhere. Field names follow
// the household input of packages/rules-ch (core/types.ts, HouseholdInput) wherever the concept is
// the same, so one ledger mapping can feed every canton (docs/design/cantons.md, section 2). Items
// carry the code of their line (./rubrics.ts), deductions negative, income and assets positive.
import type {
  Amount,
  BusinessInput,
  CommuteMode,
  EnginePerson,
  IfdResult,
  LimitApplied,
  Line,
  Text,
  PartYearRates,
  HomeResult,
  OwnHomeInput,
} from '@taxpresso/rules-ch';
import type { Confession } from './communes.js';
import type { TgTaxYear } from './params.js';

export type {
  Amount,
  CommuteMode,
  EnginePerson,
  InputStatus,
  LimitApplied,
  Line,
  Text,
} from '@taxpresso/rules-ch';

/** Whose an item is: person 1 (p1), person 2 (p2) or the household. */
export type ItemPerson = EnginePerson | 'household';

/** Whose accounts and securities: a person, the household, or a minor child (declared with the parents). */
export type MovableOwner = ItemPerson | `child${number}`;

/** One salary certificate (Lohnausweis). */
export interface EmploymentInput {
  id?: string;
  /** Box 8, gross salary. */
  gross: Amount;
  /** Box 9, AHV/IV/EO/ALV/NBUV contributions. */
  socialContributions?: Amount;
  /** Box 10.1, ordinary pension fund contributions. */
  pensionFund?: Amount;
  /** Box 10.2, pension fund buy-ins taken from the salary (the net salary, box 11, is after them). */
  pensionBuyIn?: Amount;
  /** Box G: canteen or meal vouchers, so lunch counts at half (BKV § 2 Abs. 2). */
  canteen?: boolean;
  /** Box F: transport to work provided, so no travel costs. */
  freeTransport?: boolean;
  /** A side job (Nebenerwerb), whose costs are the flat share of BKV § 4b. */
  side?: boolean;
}

export interface PersonInput {
  id: EnginePerson;
  employments?: readonly EmploymentInput[];
  /** Loss-of-earnings allowances (sickness, accident, IV daily allowances, military service). */
  replacementIncome?: Amount;
  /** Unemployment benefits not on a salary certificate. */
  unemploymentBenefits?: Amount;
  /** One sole proprietorship's year (./business.ts). */
  business?: BusinessInput;
  /** Its rough profit, while the accounts aren't in. */
  selfEmploymentProfit?: Amount;
  /** AHV/IV pensions, in full. */
  pensionAvs?: Amount;
  /** Pension fund pensions, the taxable amount. */
  pensionOccupational?: Amount;
  /** Other pensions, the taxable amount (for a life annuity, its taxable share). */
  pensionOther?: Amount;
  /** Alimony received for oneself. */
  alimonyReceived?: Amount;
  /** Paid into pillar 3a in the year. */
  pillar3a?: Amount;
  /** Pillar 3a catch-up payment (deductible from the 2026 return, for gaps from 2025). */
  pillar3aCatchUp?: Amount;
  /** Pension fund buy-ins paid directly, besides box 10.2. */
  pensionBuyIn?: Amount;
  /** Member of a pension fund. Default: when a certificate shows box 10.1 or 10.2. */
  hasPensionFund?: boolean;
  /**
   * What public transport to work cost in the year, or for a car or a motorbike when public
   * transport could be used, what it would have cost.
   */
  commuteCost?: Amount;
  /** How the person got to work. */
  commuteMode?: CommuteMode;
  /** Working days with lunch away from home. */
  mealDays?: number;
  mealFacts?: readonly string[];
  /** Other professional costs actually paid, instead of the flat amount when higher. */
  otherProfessionalCosts?: Amount;
  /** Professional training paid. */
  trainingCosts?: Amount;
  /**
   * At the AHV age, or unable to work (erwerbsunfähig), at the end of the year, for the deduction
   * of StG § 36 Abs. 2 Ziff. 3. A widowed taxpayer has it in any case.
   */
  old?: boolean;
}

/**
 * Where a child stands for the child deduction and as a minor (StG § 36 Abs. 2 Ziff. 1; StP 36
 * Nr. 1 ch. 4.2.1), on 31 December:
 * - `under16`: under 16;
 * - `minor`: 16 or 17, not in training;
 * - `minor_training`: 16 or 17, in training (an apprenticeship, a school);
 * - `training`: 18 or 19, in training;
 * - `training_20`: 20 to 25, in training;
 * - `adult_26`: 26 or older, in training or unable to work.
 */
export type ChildBand =
  'under16' | 'minor' | 'minor_training' | 'training' | 'training_20' | 'adult_26';

/**
 * Parents taxed apart who share a child's custody, without child support (StV § 12a; StP 36 Nr. 6
 * and 37 Nr. 1 ch. 3): living together or apart, and who pays more for the child, or looks after it
 * more.
 */
export type SharedCare = 'together_more' | 'together_less' | 'apart_more' | 'apart_less';

export interface ChildInput {
  /**
   * 'full': in your care alone (or with your spouse). 'shared': shared custody with a parent you
   * are not taxed with; who counts the child depends on child support, then on `sharedCare`.
   */
  custody: 'full' | 'shared';
  /** Lives in your household. Default true. */
  livesWithYou?: boolean;
  /** Its age and training. Needed for the child deduction. */
  band?: ChildBand;
  /** Under 14, for childcare. Default true when childcare is given. */
  under14?: boolean;
  /** Childcare by third parties paid for this child. */
  childcare?: Amount;
}

export interface TgEngineInput {
  taxYear: TgTaxYear;
  /** Commune of residence on 31 December, by its federal number. */
  communeBfs: number;
  /** Registered partners are 'married'; separated spouses are taxed apart, like 'single'. */
  civilStatus: 'single' | 'married' | 'separated' | 'divorced' | 'widowed';
  people: readonly PersonInput[];
  children?: readonly ChildInput[];
  /**
   * A parent not taxed with the other parent, shared custody: child support for the children.
   * 'receives': they count here; 'pays': they count for the other parent; 'none': `sharedCare`.
   */
  childSupport?: 'receives' | 'pays' | 'none';
  /** Shared custody without child support: who counts the children in Thurgau. */
  sharedCare?: SharedCare;
  /**
   * The federal parental scale for a parent sharing custody without child support: true when this
   * parent earns more (ch-na-circulaire-30-epoux-famille p. 24). Unknown, the federal tax is not
   * computed.
   */
  ifdParentalScale?: boolean;
  /** Opt-in church tax: each adult's church. */
  church?: { p1?: Confession; p2?: Confession };
  household?: {
    /**
     * Childcare by third parties paid for the household as a whole (the invoices of a crèche, say),
     * when not given per child: it counts where it can be told apart per child (./compute.ts).
     */
    childcare?: Amount;
    /** Child support received for minor children. */
    childSupportReceived?: Amount;
    /** Other taxable income, as given. */
    otherIncome?: Amount;
    /** Private health insurance premiums paid (gross). */
    healthPremiums?: Amount;
    /** Private accident insurance premiums. */
    accidentPremiums?: Amount;
    /** Life and annuity insurance premiums. */
    lifeInsurancePremiums?: Amount;
    /** Interest on savings, as in the securities list. */
    savingsInterest?: Amount;
    /** Premium subsidies received. */
    healthSubsidy?: Amount;
    /** Illness and accident costs left to pay. */
    medicalCosts?: Amount;
    /** Donations to tax-exempt Swiss organisations and public bodies. */
    donations?: Amount;
    /** Payments to political parties. */
    politicalParty?: Amount;
    /** Alimony paid to a former or separated spouse. */
    alimonyPaid?: Amount;
    /** Child support paid for minor children. */
    childSupportPaid?: Amount;
    /** Private debt interest paid, a mortgage's included. */
    debtInterest?: Amount;
    /** Private debts on 31 December. */
    debts?: Amount;
    /** Costs of having securities managed by third parties, as paid. */
    bankFees?: Amount;
    /** Cash, gold and other precious metals. */
    cash?: Amount;
    /** Life and annuity insurance, surrender value. */
    lifeInsuranceValue?: Amount;
    /** Vehicles, at market value. */
    vehicles?: Amount;
    /** Other assets (boats, collections, works of art, jewellery), at market value. */
    otherAssets?: Amount;
  };
  /**
   * Accounts and securities: value on 31 December and gross income. A minor child's are taxed with
   * the parents (StG § 12 Abs. 2).
   */
  movable?: readonly { owner: MovableOwner; value?: Amount; income?: Amount }[];
  /** The home its owners live in (./home.ts): its rental value, its upkeep and its value. */
  home?: OwnHomeInput;
}

export interface Item extends Line {
  /** The code of the line (./rubrics.ts), this program's own: no form prints it. */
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
  /** The commune's multiplier, its schools' included, in hundredths of a percent of the einfache Steuer. */
  rate: number;
}

/** The church tax as computed: the rate of each adult's church, half each in a mixed marriage. */
export interface ChurchShare {
  /** Whose: p1, p2, or 'household' when both spouses (or the one adult) share one church. */
  person: ItemPerson;
  confession: Exclude<Confession, 'none'>;
  /** Hundredths of a percent of the einfache Steuer. */
  rate: number;
  /** The share of the einfache Steuer it applies to, in percent: 100, or 50 in a mixed marriage. */
  share: 100 | 50;
}

/** The cantonal, communal and church tax (Staats-, Gemeinde- und Kirchensteuer), named `icc`. */
export interface TgIccResult {
  items: Item[];
  /** All the income. */
  grossIncome: Line;
  /** All the deductions before the Nettoeinkommen. */
  totalDeductions: Line;
  /** Nettoeinkommen: the base of the illness costs' excess and the donations' cap. */
  netIncomeBase: Line;
  /**
   * The illness and accident costs you bore and the excess of 5 % of the Nettoeinkommen; the
   * deduction is among the items. Null without such costs.
   */
  medical: { costs: Line; threshold: Line } | null;
  /** Reineinkommen: after every deduction except the social deductions. */
  netIncome: Line;
  /** Steuerbares Einkommen. */
  taxableIncome: Line;
  /** Vollsplitting: married couples and single parents (StG § 37 Abs. 2). */
  splitting: boolean;
  /**
   * The income that sets the rate: the taxable income in whole CHF 100, or with Vollsplitting half
   * of that.
   */
  rateIncome: Line;
  wealth: {
    items: Item[];
    grossWealth: Line;
    /** Reinvermögen. */
    netWealth: Line;
    /** Steuerbares Vermögen. */
    taxableWealth: Line;
  };
  taxes: {
    /** The einfache Steuer on income (StG § 37), at 100 percent. */
    simpleIncome: Line;
    /** The einfache Steuer on wealth (StG § 54), at 100 percent. */
    simpleWealth: Line;
    /** The cantonal tax on income: the einfache Steuer times the cantonal multiplier. */
    cantonalIncome: Line;
    /** The communal tax on income: the einfache Steuer times the commune's multiplier. */
    communalIncome: Line;
    cantonalWealth: Line;
    communalWealth: Line;
    /** The church tax on income and wealth, only when asked for and a member. */
    church: Line | null;
    churchShares: ChurchShare[];
    /** The tax credit for minor children, off these taxes (StG § 188a Abs. 2), negative. */
    childCredit: Line | null;
    total: Line;
  };
}

/**
 * The federal direct tax (direkte Bundessteuer) the tax office derives from the same return
 * (./ifd.ts): the same income lines, the federal deductions, and the federal social deductions.
 */
export interface TgIfdResult extends IfdResult {
  items: Item[];
  /** The total of the deductions, federal amounts. */
  totalDeductions: Line;
  /** Nettoeinkommen, federal: the base of the shares of the illness costs and the donations. */
  netIncomeBase: Line;
}

export interface TgTaxResult {
  canton: 'TG';
  taxYear: TgTaxYear;
  commune: CommuneRef;
  icc: TgIccResult | null;
  /** The federal tax (packages/rules-ch's rules, on this return's lines); null when not computed. */
  ifd: TgIfdResult | null;
  /** The cantonal, communal (and church, when asked for) tax and the federal tax, when both are computed. */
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

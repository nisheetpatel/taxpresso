// The Solothurn engine's input and result. Money is integer centimes everywhere. Field names follow
// the household input of packages/rules-ch (core/types.ts, HouseholdInput) wherever the concept is
// the same, so one ledger mapping can feed every canton (docs/design/cantons.md, section 2). Items
// carry the code of their line (./rubrics.ts), deductions negative, income and assets positive.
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
import type { Confession } from './communes.js';
import type { SoTaxYear } from './params.js';
import type { Divisor } from './tariff.js';

export type {
  Amount,
  CommuteMode,
  EnginePerson,
  InputStatus,
  LimitApplied,
  Line,
  Text,
} from '@taxpresso/rules-ch';
export type { Church, Confession } from './communes.js';

/** Whose an item is: taxpayer 1 (p1), 2 (p2) or the household. */
export type ItemPerson = EnginePerson | 'household';

/** Whose accounts and securities: a person, the household, or a minor child (declared by the parents). */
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
  /** Box 10.2, pension fund buy-ins taken from the salary. */
  pensionBuyIn?: Amount;
  /** Box G: canteen or meal vouchers, so meals count at half the rate. */
  canteen?: boolean;
  /** Box F: transport to work provided, so no travel costs. */
  freeTransport?: boolean;
  /** A side job (Nebenerwerb): its costs are 20 % of its gross pay, at most its income. */
  side?: boolean;
}

export interface PersonInput {
  id: EnginePerson;
  /** One sole proprietorship's year (./business.ts). */
  business?: BusinessInput;
  employments?: readonly EmploymentInput[];
  /** Daily allowances (Taggelder) and loss-of-earnings benefits not on the salary certificate. */
  replacementIncome?: Amount;
  /** Unemployment benefits not on the salary certificate. */
  unemploymentBenefits?: Amount;
  /** AHV/IV pensions, taxed in full. */
  pensionAvs?: Amount;
  /** Pension fund pensions, the taxable amount. */
  pensionOccupational?: Amount;
  /** Other pensions, the taxable amount (for a life annuity, its income share). */
  pensionOther?: Amount;
  /** Alimony received for oneself. */
  alimonyReceived?: Amount;
  /** Paid into pillar 3a in the year. */
  pillar3a?: Amount;
  /** Pillar 3a catch-up payment (from tax year 2026, for gaps from 2025). */
  pillar3aCatchUp?: Amount;
  /** Pension fund buy-ins paid directly, besides box 10.2. */
  pensionBuyIn?: Amount;
  /** Member of a pension fund. Default: when a certificate shows box 10.1 or 10.2. */
  hasPensionFund?: boolean;
  /** Yearly public transport cost, or what it would cost a driver who could use it. */
  commuteCost?: Amount;
  commuteMode?: CommuteMode;
  /** Working days with a main meal away from home. */
  mealDays?: number;
  mealFacts?: readonly string[];
  /** Actual other professional costs, used instead of the 3 % flat when higher. */
  otherProfessionalCosts?: Amount;
  /** Professional training paid, less what others paid. */
  trainingCosts?: Amount;
}

/**
 * A child's age at the end of the year: under 14 (childcare), under 16 (its share of the church tax,
 * StG § 249 Abs. 3), under 18, or of age and still in training.
 */
export type ChildAge = 'under14' | 'under16' | 'under18' | 'adult';

export interface ChildInput {
  /**
   * 'full': the child counts for you. 'shared': parental authority shared with a parent you are not
   * taxed with; how the child counts depends on child support (childSupport).
   */
  custody: 'full' | 'shared';
  /** Lives in your household (the divisor 1.9, childcare). Default true. */
  livesWithYou?: boolean;
  age?: ChildAge;
  /** Childcare paid for this child. */
  childcare?: Amount;
}

export interface SoEngineInput {
  taxYear: SoTaxYear;
  /** Commune of residence on 31 December, by its federal number. */
  commune: number;
  /** Registered partners are 'married' (StG § 14bis, p. 6). */
  civilStatus: 'single' | 'married' | 'separated' | 'divorced' | 'widowed';
  people: readonly PersonInput[];
  children?: readonly ChildInput[];
  /**
   * A parent not taxed with the other parent, joint authority: child support for the children.
   * 'receives': the whole child deduction; 'pays': none, the support comes off instead; 'none': half.
   */
  childSupport?: 'receives' | 'pays' | 'none';
  /** Joint authority without child support: you mainly bear the children's upkeep (§ 44 Abs. 2). */
  mainUpkeep?: boolean;
  /** Widowed: your spouse died in one of the two years before this one (§ 44 Abs. 2 Bst. c). */
  recentlyWidowed?: boolean;
  /**
   * The federal parental scale for a parent sharing custody without child support: true when this
   * parent earns more (ch-na-circulaire-30-epoux-famille p. 24). Unknown, the federal tax is not
   * computed.
   */
  ifdParentalScale?: boolean;
  /**
   * The church tax, once every adult said their confession: each adult's, and each child's in the
   * order of `children` (needed under 16 when the adults or the children differ).
   */
  church?: { p1?: Confession; p2?: Confession; children?: readonly (Confession | undefined)[] };
  household?: {
    /**
     * Childcare paid for the household as a whole (the invoices of a crèche, say), when not given
     * per child: it counts where one child's limit settles it (./compute.ts).
     */
    childcare?: Amount;
    /** Health and accident insurance premiums paid, the premium subsidy received. */
    healthPremiums?: Amount;
    accidentPremiums?: Amount;
    healthSubsidy?: Amount;
    lifeInsurancePremiums?: Amount;
    savingsInterest?: Amount;
    /** Medical, accident and dental costs left to pay. */
    medicalCosts?: Amount;
    /** Donations to tax-exempt organisations. */
    donations?: Amount;
    /** Payments to political parties (one maximum per return). */
    politicalParty?: Amount;
    /** Alimony paid to a former spouse. */
    alimonyPaid?: Amount;
    /** Child support paid to the other parent for a child under their parental authority. */
    childSupportPaid?: Amount;
    /** Child support received for children under your parental authority. */
    childSupportReceived?: Amount;
    /** Private debt interest paid. */
    debtInterest?: Amount;
    /** Private debts on 31 December. */
    debts?: Amount;
    /** Costs of managing securities by third parties. */
    bankFees?: Amount;
    /** Other taxable income, as given. */
    otherIncome?: Amount;
    /** Cash, gold and other precious metals. */
    cash?: Amount;
    /** Life and annuity insurance, surrender value. */
    lifeInsuranceValue?: Amount;
    /** Vehicles, at what they would sell for used. */
    vehicles?: Amount;
    /** Other assets at market value. */
    otherAssets?: Amount;
  };
  /** The home its owners live in (./home.ts), simple cases only. */
  home?: OwnHomeInput;
  /** Accounts and securities: value on 31 December and gross income; a minor child's too. */
  movable?: readonly { owner: MovableOwner; value?: Amount; income?: Amount }[];
}

export interface Item extends Line {
  /** The line's code (./rubrics.ts). */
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
  /** The commune's Steuerfuss for natural persons, in percent of the ganze Staatssteuer. */
  rate: number;
}

/** The cantonal, communal, church and personal tax (Staats- und Gemeindesteuern), named `icc`. */
export interface SoIccResult {
  items: Item[];
  /** Total der Einkünfte. */
  grossIncome: Line;
  /** The deductions of §§ 33 to 41 (negative). */
  totalDeductions: Line;
  /** Reineinkommen. */
  netIncome: Line;
  /** The Sozialabzüge of § 43 (negative). */
  socialDeductions: Line;
  /** Steuerbares Einkommen. */
  taxableIncome: Line;
  /** § 44 Abs. 2: 19 for the rate of the income divided by 1.9, else 10. */
  divisor: Divisor;
  /** The confessions the church tax was shared by: the adults', and the children's under 16. */
  church?: { adults: readonly Confession[]; children: readonly Confession[] };
  wealth: {
    items: Item[];
    /** Total of the assets. */
    grossWealth: Line;
    /** Steuerbares Vermögen: after debts and the deductions of § 71. */
    taxableWealth: Line;
  };
  taxes: {
    /** The whole State tax (ganze Steuer) on income and on wealth, and their sum. */
    simpleIncome: Line;
    simpleWealth: Line;
    simple: Line;
    /** Staatssteuer: the whole tax times the canton's Steuerfuss. */
    cantonal: Line;
    /** Gemeindesteuer: the whole tax times the commune's Steuerfuss. */
    communal: Line;
    /** Kirchensteuer, only for members of a church that levies it. */
    church: Line | null;
    /** Personalsteuer of the canton, the commune and the parish. */
    personal: Line;
    total: Line;
  };
}

/**
 * The federal direct tax (direkte Bundessteuer) of a Solothurn household (./ifd.ts): each federal
 * deduction stands on the line of the same concept, the federal-only ones on lines of their own.
 */
export interface SoIfdResult extends IfdResult {
  items: Item[];
  /** The federal deductions before the medical costs and donations, added up. */
  totalDeductions: Line;
  /**
   * The net income before the medical costs and donations (Form. 2a, chiffre 20): the base of the
   * medical threshold and the donations cap.
   */
  baseIncome: Line;
}

export interface SoTaxResult {
  canton: 'SO';
  taxYear: SoTaxYear;
  commune: CommuneRef;
  icc: SoIccResult | null;
  /** The federal tax (./ifd.ts, packages/rules-ch's rules), or null with why in `unsupported`. */
  ifd: SoIfdResult | null;
  /** The cantonal, communal, church and personal tax and the federal tax, when both are computed. */
  total: number | null;
  estimates: { id: string; what: Text }[];
  needsOk: number;
  complete: boolean;
  incomplete: Text[];
  assumptions: Text[];
  notCounted: Text[];
  unsupported: Text[];
  unverifiedRules: Text[];
  /** Every cap, threshold, minimum or flat-or-actual choice a rule applied, in both taxes. */
  limits: LimitApplied[];
  /** The home its owners live in: its lines in each tax (packages/rules-ch, homeReturn). */
  home?: HomeResult;
  /** Why that home isn't prepared, when it is outside the simple case: also in `unsupported`. */
  homeRefused?: Text[];
  /** Part of the year only: the period and the income for the rate (./part-year.ts). */
  partYear?: PartYearRates;
}

// The Neuchâtel engine's input and result. Money is integer centimes everywhere. Field names follow
// the household input of packages/rules-ch (core/types.ts, HouseholdInput) wherever the concept is
// the same, so one ledger mapping can feed every canton (docs/design/cantons.md, section 2). Items
// carry the code of the line on the Neuchâtel return (./rubrics.ts), deductions negative, income and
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
import type { NeTaxYear } from './params.js';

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

/** Whose accounts and securities: a person, the household, or a minor child (declared by the parent). */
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
  /** Box 10.2, pension fund buy-ins taken from the salary (counted in the base of the 3 % flat). */
  pensionBuyIn?: Amount;
  /** Box G: canteen or meal vouchers, so lunch counts at half (6.4, letter B). */
  canteen?: boolean;
  /** Box F: transport to work provided, so no travel costs. */
  freeTransport?: boolean;
  /** A side job (activité dépendante accessoire, 1.12), whose costs are the 20 % flat (6.5). */
  side?: boolean;
}

export interface PersonInput {
  id: EnginePerson;
  employments?: readonly EmploymentInput[];
  /** 1.42: sickness, accident or loss-of-earnings allowances not on a salary certificate. */
  replacementIncome?: Amount;
  /** 1.41: unemployment benefits not on a salary certificate. */
  unemploymentBenefits?: Amount;
  /** One sole proprietorship's year (./business.ts). */
  business?: BusinessInput;
  /** Its rough profit, while the accounts aren't in. */
  selfEmploymentProfit?: Amount;
  /** 2.1: AVS/AI pensions. */
  pensionAvs?: Amount;
  /** 2.2: pension fund pensions. */
  pensionOccupational?: Amount;
  /** 2.4: other pensions, the taxable amount (for a life annuity, its taxable income share). */
  pensionOther?: Amount;
  /** 2.5: alimony received for oneself. */
  alimonyReceived?: Amount;
  /** 6.1: paid into pillar 3a in the year. */
  pillar3a?: Amount;
  /** 6.1: pillar 3a catch-up payment (from tax year 2026, for gaps from 2025). */
  pillar3aCatchUp?: Amount;
  /** 6.1: pension fund buy-ins paid directly, besides box 10.2. */
  pensionBuyIn?: Amount;
  /** Member of a pension fund. Default: when a certificate shows box 10.1 or 10.2. */
  hasPensionFund?: boolean;
  /**
   * 6.4, letter A: what the trip to work cost a year by public transport (2nd class), or for a car
   * or a motorbike when public transport could be used, what it would have cost.
   */
  commuteCost?: Amount;
  /** 6.4, letter A: how the person got to work. */
  commuteMode?: CommuteMode;
  /** 6.4, letter B: working days with lunch away from home. */
  mealDays?: number;
  mealFacts?: readonly string[];
  /** 6.4, letter C: actual other professional costs, used instead of the 3 % flat when higher. */
  otherProfessionalCosts?: Amount;
  /** 6.14: professional training paid. */
  trainingCosts?: Amount;
}

/** A child's age band at the end of the year, as 7.2 reads it: 0 to 3, 4 to 13, 14 and over. */
export type ChildBand = 'under4' | 'under14' | 'from14';

export interface ChildInput {
  /**
   * 'full': the child is at your charge. 'shared': alternating custody with a parent you are not
   * taxed with; child support decides who counts the child.
   */
  custody: 'full' | 'shared';
  /** Lives in your household (the rate of 52 %, childcare). Default true. */
  livesWithYou?: boolean;
  /** The age completed on 31 December: the child deduction (7.2) and childcare (6.13) read it. */
  band?: ChildBand;
  /** 6.13: childcare paid for this child. */
  childcare?: Amount;
}

export interface NeEngineInput {
  taxYear: NeTaxYear;
  /** Commune of residence on 31 December, all year: its BFS number, or its name or slug. */
  commune: string | number;
  /** Registered partners are 'married'; separated spouses are taxed apart, like 'single'. */
  civilStatus: 'single' | 'married' | 'separated' | 'divorced' | 'widowed';
  people: readonly PersonInput[];
  children?: readonly ChildInput[];
  /**
   * A parent not taxed with the other parent, alternating custody: child support for the children.
   * 'receives': they count in full here; 'pays': they count for the other parent; 'none': half the
   * child deduction each (RELCdir art. 4).
   */
  childSupport?: 'receives' | 'pays' | 'none';
  /**
   * Alternating custody without child support: true when this parent has the higher net income. That
   * parent has the rate of 52 % (RELCdir art. 4) and the federal parental scale
   * (ch-na-circulaire-30-epoux-famille p. 24).
   */
  ifdParentalScale?: boolean;
  household?: {
    /**
     * 6.13: childcare paid for the household as a whole (the invoices of a crèche, say), when not
     * given per child: it counts where it can be told apart per child (./compute.ts).
     */
    childcare?: Amount;
    /** 6.8: health insurance premiums paid (basic and supplementary). */
    healthPremiums?: Amount;
    /** 6.8: accident and loss-of-earnings insurance premiums paid privately. */
    accidentPremiums?: Amount;
    /** 6.8: health insurance premium subsidy received, taken off the premiums. */
    healthSubsidy?: Amount;
    /** 6.8: life and pure-risk insurance premiums. */
    lifeInsurancePremiums?: Amount;
    /** 6.8: interest on savings (part of the accounts' income in `movable`). */
    savingsInterest?: Amount;
    /** 6.17: medical, pharmaceutical and dental costs left to pay. */
    medicalCosts?: Amount;
    /** 6.18: donations to tax-exempt Swiss organisations and public bodies. */
    donations?: Amount;
    /** 6.12: payments to political parties. */
    politicalParty?: Amount;
    /** 6.10: alimony paid to a former spouse. */
    alimonyPaid?: Amount;
    /** 6.10: child support paid for minor children. */
    childSupportPaid?: Amount;
    /** 2.5: child support received for minor children. */
    childSupportReceived?: Amount;
    /** 6.2: private debt interest paid. */
    debtInterest?: Amount;
    /** 6.2: private debts on 31 December. */
    debts?: Amount;
    /** 3.1: costs of keeping securities and accounts, as admitted. */
    bankFees?: Amount;
    /** 5.1: other taxable income, as given. */
    otherIncome?: Amount;
    /** 3.2: cash, gold and other precious metals. */
    cash?: Amount;
    /** 5.2: life and annuity insurance, surrender value. */
    lifeInsuranceValue?: Amount;
    /** 5.3: cars, motorbikes and the like, at their market value. */
    vehicles?: Amount;
    /** 5.4: collections, works of art, jewellery and other assets. */
    otherAssets?: Amount;
  };
  /** 3.1, accounts and listed securities (annex 1): value on 31 December and gross income. */
  movable?: readonly { owner: MovableOwner; value?: Amount; income?: Amount }[];
  /** The home its owners live in (./home.ts): 4.1. */
  home?: OwnHomeInput;
}

export interface Item extends Line {
  /** The line's code on the Neuchâtel return (./rubrics.ts). */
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
  /** The communal coefficient applied, in hundredths of a percent. */
  rate: number;
}

/**
 * The lines of the return down to the taxable income and wealth (11): what is typed on the return.
 */
export interface NeReturnLines {
  items: Item[];
  /** 5.5: the income lines added up. */
  grossIncome: Line;
  /** 6.16, revenu net 1: less the deductions 6.1 to 6.14; the base of 6.17 and 6.18. */
  netIncome: Line;
  /** 6.19, revenu net 2: less the medical costs and donations; the base of 7.1. */
  incomeAfterCosts: Line;
  /** 11, revenu imposable: less the social deductions (7.4), in whole CHF 100 for the tax. */
  taxableIncome: Line;
  wealth: {
    items: Item[];
    /** 5.5: the assets added up. */
    grossWealth: Line;
    /** 6.16, fortune nette: less the debts. */
    netWealth: Line;
    /** 11, fortune imposable, in whole CHF 1,000 for the tax. */
    taxableWealth: Line;
  };
}

/**
 * The cantonal and communal tax (impôt direct cantonal et communal, ICD), named `icc` as in every
 * canton: the lines of the return and the taxes on them.
 */
export interface NeIccResult extends NeReturnLines {
  /** Married couple or single parent living with their children: the rate of 52 % (splitting). */
  family: boolean;
  /** The income the rate is read at. */
  rateIncome: Line;
  /** The rate applied, in ten-thousandths of a percent (8.9819 % -> 89_819). */
  rate: number;
  taxes: {
    /** Impôt de base (coefficient 1.00) on income. */
    incomeBase: Line;
    /** Impôt cantonal sur le revenu, before the rebate per child. */
    cantonalBeforeRebate: Line;
    /** Rabais d'impôt: 200 francs per child, never more than the cantonal tax; negative or zero. */
    rebate: Line;
    /** Impôt cantonal sur le revenu, less the rebate. */
    cantonalIncome: Line;
    /** Impôt communal sur le revenu: the base tax times the commune's coefficient. */
    communalIncome: Line;
    /** Impôt de base (coefficient 1.00) on wealth. */
    wealthBase: Line;
    cantonalWealth: Line;
    communalWealth: Line;
    total: Line;
  };
}

/**
 * The federal direct tax (impôt fédéral direct) as the tax office derives it from the return: the
 * return has no annex for it, the office adapts the amounts of its deductions
 * (ne-2025-guide-instructions-generales-pp p. 12), ./ifd.ts. `items` are the lines of the federal
 * column, each on the return's code.
 */
export interface NeIfdResult extends IfdResult {
  items: Item[];
  /** 6.16 for the federal tax: the base of the medical costs (6.17) and the donations (6.18). */
  incomeAfterDeductions: Line;
}

export interface NeTaxResult {
  canton: 'NE';
  taxYear: NeTaxYear;
  commune: CommuneRef;
  icc: NeIccResult | null;
  /** The federal tax the tax office derives from the return (./ifd.ts), or null. */
  ifd: NeIfdResult | null;
  /** The lines of the return (the values to type), when the taxes are computed; else null. */
  form: NeReturnLines | null;
  /** The cantonal and communal tax and the federal tax, when both are. */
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

// The Jura engine's input and result. Money is integer centimes everywhere. Field names follow
// the household input of packages/rules-ch (core/types.ts, HouseholdInput) wherever the concept is
// the same, so one ledger mapping can feed every canton (docs/design/cantons.md, section 2). Items
// carry the code of the line on the Jura return (./rubrics.ts), deductions negative, income and
// assets positive.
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
import type { JuTaxYear } from './params.js';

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
  /** Box 10.2, pension fund buy-ins taken from the salary: added back on 100, deducted on 515. */
  pensionBuyIn?: Amount;
  /** Box G: canteen or meal vouchers, so lunch counts at half. */
  canteen?: boolean;
  /** Box F: transport to work provided, so no travel costs. */
  freeTransport?: boolean;
  /** A side job (activité salariée accessoire, code 110). */
  side?: boolean;
}

export interface PersonInput {
  id: EnginePerson;
  employments?: readonly EmploymentInput[];
  /** 240: sickness, accident or loss-of-earnings allowances not on a salary certificate. */
  replacementIncome?: Amount;
  /** 230: unemployment benefits not on a salary certificate. */
  unemploymentBenefits?: Amount;
  /** One sole proprietorship's year: codes 140 to 190, 735 and 810 (./business.ts). */
  business?: BusinessInput;
  /** Its rough profit, while the accounts aren't in. */
  selfEmploymentProfit?: Amount;
  /** 200: AVS/AI pensions. Receiving them opens the deduction for pensioners (670). */
  pensionAvs?: Amount;
  /** 220: pension fund pensions. */
  pensionOccupational?: Amount;
  /** 240: other pensions, the taxable amount (for a life annuity, its taxable income share). */
  pensionOther?: Amount;
  /** 250: alimony received for oneself. */
  alimonyReceived?: Amount;
  /** 520: paid into pillar 3a in the year. */
  pillar3a?: Amount;
  /** 520: pillar 3a catch-up payment (from tax year 2026, for gaps from 2025). */
  pillar3aCatchUp?: Amount;
  /** 515: pension fund buy-ins paid directly, besides box 10.2. */
  pensionBuyIn?: Amount;
  /** Member of a pension fund. Default: when a certificate shows box 10.1 or 10.2. */
  hasPensionFund?: boolean;
  /**
   * 500: what the trip to work cost a year by public transport (2nd class), or for a car or a
   * motorbike when public transport could be used, what it would have cost.
   */
  commuteCost?: Amount;
  /** 500: how the person got to work. */
  commuteMode?: CommuteMode;
  /** 500: working days with lunch away from home. */
  mealDays?: number;
  mealFacts?: readonly string[];
  /**
   * 500: union dues, professional books above CHF 1,000 and a study at home, on top of the general
   * costs (ju-na-ordonnance-frais-professionnels art. 11 al. 3, 12 and 15).
   */
  otherProfessionalCosts?: Amount;
  /**
   * Work rate of the main employment over the year, in percent: the general costs are in proportion
   * to it (ju-2025-guide-general p. 54).
   */
  workRate?: number;
  /** 549: professional training paid. */
  trainingCosts?: Amount;
}

export interface ChildInput {
  /**
   * 'full': the child is at your charge alone (or a married couple's). 'shared': with a parent you
   * are not taxed with, who has parental authority too; what each may deduct depends on child
   * support (ju-2025-guide-general p. 10 to 13).
   */
  custody: 'full' | 'shared';
  /** Lives in your household (the family scale, childcare). Default true. */
  livesWithYou?: boolean;
  /** Under 14, for childcare. Default true when childcare is given. */
  under14?: boolean;
  /** 555: childcare paid for this child. */
  childcare?: Amount;
  /**
   * For the insurance maximum (525): 'child' up to the year of their 18th birthday (default),
   * 'young' after it, up to 25 and in training; 'adult' (over 25) is not supported.
   */
  age?: 'child' | 'young' | 'adult';
}

/** The two recognised churches (guide p. 49); 'none' for anyone else. */
export type Confession = 'catholic' | 'reformed' | 'none';

export interface JuEngineInput {
  taxYear: JuTaxYear;
  /** Commune of residence on 31 December, all year: its BFS number, or its name or slug. */
  commune: string | number;
  /** Registered partners are 'married'; separated spouses are taxed apart, like 'single'. */
  civilStatus: 'single' | 'married' | 'separated' | 'divorced' | 'widowed';
  people: readonly PersonInput[];
  children?: readonly ChildInput[];
  /**
   * A parent not taxed with the other parent: child support for the shared children. 'receives':
   * they count in full here; 'pays': they count for the other parent; 'none': each parent has half
   * of each deduction.
   */
  childSupport?: 'receives' | 'pays' | 'none';
  /**
   * Shared custody without child support: this parent has the family scale, because the child mainly
   * lives with them or, in equal parts, because their net income is the lower one (guide p. 12).
   */
  familyScaleParent?: boolean;
  /** Not married: keeps house alone, or alone with their children (LI art. 35 al. 1). */
  aloneWithChildren?: boolean;
  /** Divorced or separated, own household, no child at charge: minor children who visit (600). */
  visitingChildren?: boolean;
  /**
   * Opt-in church tax (impôt ecclésiastique): each adult's church, and the former commune where the
   * Catholic rate still differs inside a merged one.
   */
  church?: { p1?: Confession; p2?: Confession; parish?: string };
  household?: {
    /**
     * 555: childcare paid for the household as a whole (the invoices of a crèche, say), when not
     * given per child: it counts where it can be told apart per child (./compute.ts).
     */
    childcare?: Amount;
    /** 5250: health and accident insurance premiums paid, before any subsidy. */
    healthPremiums?: Amount;
    /** 5250: other accident insurance premiums. */
    accidentPremiums?: Amount;
    /** 5252: premium subsidy received (réduction des primes). */
    healthSubsidy?: Amount;
    /** 5254: life and annuity insurance premiums. */
    lifeInsurancePremiums?: Amount;
    /** 5256: interest on savings (part of the accounts' income in `movable`). */
    savingsInterest?: Amount;
    /** 580: medical, pharmaceutical and dental costs left to pay. */
    medicalCosts?: Amount;
    /** 585: donations to tax-exempt Swiss organisations and public bodies. */
    donations?: Amount;
    /** 548: payments to political parties. */
    politicalParty?: Amount;
    /** 540: alimony paid to a former spouse. */
    alimonyPaid?: Amount;
    /** 545: child support paid for minor children. */
    childSupportPaid?: Amount;
    /** 260: child support received for minor children. */
    childSupportReceived?: Amount;
    /** 530: private debt interest paid. */
    debtInterest?: Amount;
    /** 800: private debts on 31 December. */
    debts?: Amount;
    /** 340: costs of keeping securities and accounts, as admitted. */
    bankFees?: Amount;
    /** 400: other taxable income, as given. */
    otherIncome?: Amount;
    /** 780: cash, gold and other precious metals. */
    cash?: Amount;
    /** 770: life and annuity insurance, surrender value. */
    lifeInsuranceValue?: Amount;
    /** 760: cars and other vehicles, after the yearly depreciation of 45 %. */
    vehicles?: Amount;
    /** 780: collections, works of art, jewellery and other assets. */
    otherAssets?: Amount;
  };
  /**
   * 340 and 740, accounts and listed securities (form 5A): value on 31 December and gross income,
   * minor children's included.
   */
  movable?: readonly { owner: MovableOwner; value?: Amount; income?: Amount }[];
  /** The home its owners live in (./home.ts): 300 or 310, and 700. */
  home?: OwnHomeInput;
}

export interface Item extends Line {
  /** The line's code on the Jura return, (./rubrics.ts). */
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
  /** The commune's quotité, in hundredths (2.10 -> 210). */
  rate: number;
}

/**
 * The lines of the return down to the taxable income (690) and wealth (890): what is typed on the
 * return, the same whether or not the taxes can be computed.
 */
export interface JuReturnLines {
  items: Item[];
  /** 490: the income lines added up. */
  grossIncome: Line;
  /** 560, revenu net I: less the deductions 500 to 555; the base of 580 and 585. */
  netIncome: Line;
  /** 590, revenu net II: less the medical costs and donations. */
  incomeAfterCosts: Line;
  /** 690, revenu imposable: less the personal deductions (600 to 680), in whole CHF 100. */
  taxableIncome: Line;
  wealth: {
    items: Item[];
    /** The assets added up. */
    grossWealth: Line;
    /** 840, fortune nette: less the debts. */
    netWealth: Line;
    /** 890, fortune imposable: less the deductions 860 and 870, in whole CHF 1,000. */
    taxableWealth: Line;
  };
}

/**
 * The cantonal, communal and church tax (impôt cantonal, communal et paroissial), named `icc` as in
 * every canton: the lines of the return and the taxes on them.
 */
export interface JuIccResult extends JuReturnLines {
  /** Married couple, or a parent keeping house alone with their children: the family scale. */
  family: boolean;
  /** The income the rate is read at. */
  rateIncome: Line;
  taxes: {
    /** Impôt d'Etat on income: the unit tax times the State's quotité. */
    cantonalIncome: Line;
    /** Impôt communal on income: the unit tax times the commune's quotité. */
    communalIncome: Line;
    cantonalWealth: Line;
    communalWealth: Line;
    /** Impôt ecclésiastique, on both together, only when asked for. */
    church: Line | null;
    total: Line;
  };
}

/**
 * The federal direct tax (impôt fédéral direct) as the tax office derives it from the return, with
 * the differences the guide marks "IFD" next to each code, ./ifd.ts. `items` are the lines of the
 * federal column, each on the return's code: the cantonal amount where the guide marks no
 * difference, the federal one (packages/rules-ch) where it does.
 */
export interface JuIfdResult extends IfdResult {
  items: Item[];
  /** 560 for the federal tax: the base of the medical costs (580) and the donations (585). */
  incomeAfterDeductions: Line;
}

export interface JuTaxResult {
  canton: 'JU';
  taxYear: JuTaxYear;
  commune: CommuneRef;
  icc: JuIccResult | null;
  /** The federal tax the tax office derives from the return (./ifd.ts), or null. */
  ifd: JuIfdResult | null;
  /**
   * The lines of the return (the values to type), when the taxes are computed; else null. `details`:
   * the parts of 525 and 580 the return asks for one by one (5250 to 5259, 570 and 575).
   */
  form: (JuReturnLines & { details: Item[] }) | null;
  /** The cantonal, communal (and church, when asked for) tax and the federal tax, when both are. */
  total: number | null;
  estimates: { id: string; what: Text }[];
  needsOk: number;
  complete: boolean;
  incomplete: Text[];
  /** A tax the documents don't settle (the church's), left out: the total is at least this. */
  floor?: Text[];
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

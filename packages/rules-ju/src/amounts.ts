// The deduction amounts of one Jura tax year, as the engine reads them. Money in centimes, rates in
// basis points (1 % = 100). Each year's values, with their citations, are in ./<year>/amounts.ts:
// the yearly decree that indexes the law's amounts (LI art. 2a to 2d), the ordinance on professional
// costs, and the federal pillar 3a limits. The law itself prints older amounts, never used.
import type { Cited, MealAmounts, Pillar3aAmounts } from '@taxpresso/rules-ch';

/** A flat share between a minimum and a maximum. */
export interface FlatShare {
  rateBp: number;
  min: number;
  max: number;
}

export interface JuAmounts {
  /** 500: instead of the actual costs, a share of the salary up to a maximum (LI art. 24 let. a). */
  professionalFlat: Cited<{ rateBp: number; max: number }>;
  /** 500: bike or moped with a yellow plate, a year. */
  bikePerYear: Cited<number>;
  /**
   * 500, when public transport can't be used: a car, in centimes per km. One rate for the whole
   * distance of the year, by its band: [below so many km, the rate].
   */
  carPerKm: Cited<readonly (readonly [number, number])[]>;
  /** 500, the same for a motorbike with a white plate. */
  motorbikePerKm: Cited<number>;
  /** The working days of a full year. */
  yearDays: Cited<number>;
  /** 500, lunch away from home: per day and a year; half with a canteen. */
  meals: Cited<MealAmounts>;
  /** 500, general professional costs of a full-time job held all year. */
  generalCosts: Cited<number>;
  /** 500, a side job: a share of its net income. */
  sideJobFlat: Cited<FlatShare>;
  /** 505, both spouses work: at most. */
  twoEarner: Cited<number>;
  /** 520, pillar 3a: the federal limits. */
  pillar3a: Cited<Pillar3aAmounts>;
  /**
   * 525, insurance premiums and interest on savings together: at most, by household, more per child
   * up to 18, per young person in training and per person paying into neither pillar 2 nor 3a.
   */
  insurance: Cited<{
    married: number;
    other: number;
    child: number;
    young: number;
    notContributing: number;
  }>;
  /** 530, private debt interest: up to the gross income from wealth plus this. */
  debtInterestExtra: Cited<number>;
  /** 548, political parties: at most. */
  party: Cited<number>;
  /** 549, professional training: at most. */
  training: Cited<number>;
  /** 555, childcare: at most per child under 14. */
  childcare: Cited<number>;
  /** 580, medical costs: only the part above this share of the net income I (560). */
  medicalThresholdBp: Cited<number>;
  /** 585, donations: at most this share of the net income I (560). */
  donationsBp: Cited<number>;
  /** 600: divorced or separated, own household, no child at charge, minor children who visit. */
  visitingRights: Cited<number>;
  /** 610: a parent who works and keeps house with their children, alone. */
  workingParent: Cited<number>;
  /** 620: per child; per child from three children on. */
  children: Cited<{ each: number; eachFromThree: number }>;
  /**
   * 670, AVS/AI pensioners: the amount (one pension, two pensions), whole up to an income limit,
   * then `cut` less for each started `step`, rounded down to CHF 100. The income is the net income II
   * less the deductions 600 to 660, plus the losses on property, plus `wealthBp` of the taxable
   * wealth above `wealthFree`.
   */
  pensioner: Cited<{
    one: number;
    two: number;
    limitMarried: number;
    limitOther: number;
    cut: number;
    step: number;
    wealthBp: number;
    wealthFreeMarried: number;
    wealthFreeOther: number;
  }>;
  /** 680: married couples living together. */
  married: Cited<number>;
  /** 860 and 870, wealth: a married couple; anyone else, and per child, half of it. */
  wealth: Cited<{ married: number; other: number; child: number }>;
}

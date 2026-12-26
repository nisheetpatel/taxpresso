// The deduction amounts of one Thurgau tax year, as the engine reads them. Money in centimes, rates
// in basis points (1 % = 100) unless a field says otherwise. Each year's values, with their citations,
// are in ./<year>/amounts.ts: the tax law (StG, RB 640.1), its ordinance (StV, RB 640.11), the
// ordinance on professional costs (BKV, RB 640.21) and the ordinance on the cold progression (VAKP,
// RB 640.13), which carries the social deductions of the year.
import type { Cited, MealAmounts, Pillar3aAmounts } from '@taxpresso/rules-ch';

/** The rate per km of a car up to a yearly distance, in centimes; `km` null for what is above. */
export interface CarStep {
  km: number | null;
  perKm: number;
}

export interface TgAmounts {
  /**
   * Travel to work: at most a year; a bike or a moped with a yellow plate, at most a year; a car
   * when public transport can't be used, by the km driven in the year; a motorbike with a white
   * plate, per km.
   */
  travel: Cited<{
    max: number;
    bikePerYear: number;
    car: readonly CarStep[];
    motorbikePerKm: number;
  }>;
  /** Lunch away from home, per day and a year; half with a canteen or vouchers. */
  meals: Cited<MealAmounts>;
  /** Other professional costs: a share of the net salary, at least, at most. */
  otherFlat: Cited<{ rateBp: number; min: number; max: number }>;
  /** A side job, a share of its net income, at least, at most (never more than that income). */
  sideJob: Cited<{ rateBp: number; min: number; max: number }>;
  /** Private debt interest: up to the income from wealth plus this. */
  debtInterestExtra: Cited<number>;
  /** Pillar 3a: the federal limits. */
  pillar3a: Cited<Pillar3aAmounts>;
  /**
   * Insurance premiums and savings interest: at most, spouses and everyone else, more for each
   * child, minor or in training.
   */
  insurance: Cited<{ married: number; other: number; perChild: number }>;
  /** Childcare by third parties: this share of the proven costs, at most per child under 14. */
  childcare: Cited<{ shareBp: number; max: number }>;
  /** Political parties: at most. */
  party: Cited<number>;
  /** Professional training: at most per person, the federal amount. */
  training: Cited<number>;
  /** Illness and accident costs: the part above this share of the net income. */
  medicalThresholdBp: Cited<number>;
  /**
   * Donations: deductible, all of them, once they are above `over` in the year; at most `max`, or
   * the share of the net income when that is more.
   */
  donations: Cited<{ over: number; max: number; shareBp: number }>;
  /** Costs of securities kept by third parties, flat: per mille of their value, at most. */
  custody: Cited<{ perMille: number; max: number }>;
  /** The child deductions by age and training (§ 36 Abs. 2 Ziff. 1). */
  child: Cited<{ base: number; training: number; trainingFrom20: number }>;
  /**
   * People of AHV age, unable to work or widowed (§ 36 Abs. 2 Ziff. 3): the deduction, and the net
   * income above which it goes down by `less` for every full `step` more.
   */
  old: Cited<{
    amount: number;
    aboveMarried: number;
    aboveOther: number;
    step: number;
    less: number;
  }>;
  /** The wealth free of tax: spouses, everyone else, and each child not taxed on its own. */
  wealthFree: Cited<{ married: number; other: number; perChild: number }>;
  /** The tax credit for each minor child with a child deduction (§ 188a Abs. 2). */
  childCredit: Cited<number>;
}

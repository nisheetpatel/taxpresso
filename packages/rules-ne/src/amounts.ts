// The deduction amounts of one Neuchâtel tax year, as the engine reads them. Money in centimes,
// rates in basis points (1 % = 100). The year's values, with their citations, are in
// ./<year>/amounts.ts: LCdir and RELCdir, and the canton's table of deductions for that year.
import type { Cited, MealAmounts, Pillar3aAmounts } from '@taxpresso/rules-ch';

/** The parameters of a flat share between a minimum and a maximum. */
export interface FlatShare {
  rateBp: number;
  min: number;
  max: number;
}

/**
 * A deduction that shrinks with income: the whole amount up to `limit`, then `cut` less for each
 * whole `step` above it, never below zero.
 */
export interface Tapered {
  amount: number;
  limit: number;
  cut: number;
  step: number;
}

export interface NeAmounts {
  /** 6.4, travel to work: bike, moped or light motorbike up to 50 cm3, a year. */
  bikePerYear: Cited<number>;
  /**
   * 6.4, when public transport can't be used: a car per km, by band of the year's mileage ([up to
   * km, centimes per km], the last band without end); a motorbike per km.
   */
  vehicle: Cited<{ car: readonly (readonly [number, number])[]; motorbikePerKm: number }>;
  /** The working days of a full year at 100 %, for travel and meals. */
  yearDays: Cited<number>;
  /** 6.4, meals away from home: per day and a year; half with a canteen or an allowance. */
  meals: Cited<MealAmounts>;
  /**
   * 6.4, other professional costs: a share of the net salary, between a minimum and a maximum, and
   * a larger share of a net salary under `lowSalary`.
   */
  professionalFlat: Cited<FlatShare & { lowSalary: number; lowRateBp: number }>;
  /** 6.5, a side job: a share of its net salary, between a minimum and a maximum. */
  sideJobFlat: Cited<FlatShare>;
  /**
   * 6.8, insurance premiums and interest on savings together: at most, for married couples and for
   * others, more when nobody pays into the 2nd pillar or 3a, plus so much per person at your charge.
   */
  insurance: Cited<{
    married: number;
    marriedNone: number;
    other: number;
    otherNone: number;
    perPerson: number;
  }>;
  /** 6.9, both spouses work: a share of the lower income from work, at most. */
  twoEarner: Cited<{ rateBp: number; max: number }>;
  /** 6.1, pillar 3a: the federal limits. */
  pillar3a: Cited<Pillar3aAmounts>;
  /** 6.2, private debt interest: up to the taxable income from wealth plus this. */
  debtInterestExtra: Cited<number>;
  /** 6.12, political parties: at most. */
  party: Cited<number>;
  /** 6.13, childcare: at most per child under 14. */
  childcare: Cited<number>;
  /** 6.14, professional training: at most. */
  training: Cited<number>;
  /** 6.17, medical costs: only the part above this share of the net income (6.16). */
  medicalThresholdBp: Cited<number>;
  /** 6.18, donations: at most this share of the net income (6.16), none under the minimum. */
  donations: Cited<{ shareBp: number; min: number }>;
  /**
   * 7.1, modest income, on the net income after medical costs and donations (6.19): married couples
   * and single parents living with their children; everyone else.
   */
  modest: Cited<{ family: Tapered; single: Tapered }>;
  /** 7.2, children at your charge, by age at the end of the year. */
  children: Cited<{ under4: number; under14: number; from14: number }>;
  /** The rebate per child on the cantonal income tax (LCdir art. 40c). */
  childRebate: Cited<number>;
}

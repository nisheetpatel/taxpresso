// The amounts of one Valais tax year, as the engine reads them. Money in centimes, shares in basis
// points (1 % = 100). Each year's values, with their citations, are in ./<year>/amounts.ts. The
// canton indexes most of them every year (LF art. 236; the canton's table of the year).
import type { Cited, Pillar3aAmounts } from '@taxpresso/rules-ch';

export interface VsAmounts {
  /** Annex 5, 1: a bike or moped, so much a year; a motorbike, so much a km. */
  commute: Cited<{ bikePerYear: number; motorbikePerKm: number }>;
  /** Annex 5, 1: a car, so much a km by the km driven in the year: [up to km, centimes a km]. */
  carPerKm: Cited<readonly (readonly [number, number])[]>;
  /** Driving to work counts at most this many days a year. */
  drivingDays: Cited<number>;
  /** Annex 5, 2: a meal away from home, so much a day up to so much a year; half with a canteen. */
  meals: Cited<{ perDay: number; perYear: number; halfPerDay: number; halfPerYear: number }>;
  /** Annex 5, 5: the flat amount for other professional costs, a share of the net salary. */
  professionalFlat: Cited<{ rateBp: number; min: number; max: number }>;
  /** Code 420: the flat amount taken off a side job's net pay. */
  sideJobFlat: Cited<{ rateBp: number; min: number; max: number }>;
  /** Codes 2210 and 2220, pillar 3a: the federal limits. */
  pillar3a: Cited<Pillar3aAmounts>;
  /** Code 1720, private debt interest: up to the income from wealth plus this. */
  debtInterestExtra: Cited<number>;
  /** Code 1800, costs of keeping securities: a flat share of their value, at most so much. */
  securitiesFlat: Cited<{ perMille: number; max: number }>;
  /** Code 2560, insurance premiums and savings interest: at most. */
  insurance: Cited<{ married: number; other: number; perChild: number }>;
  /** Code 2510, by the child's age at the end of the year, and so much more from the third child. */
  child: Cited<{ under6: number; from6: number; from16: number; fromThird: number }>;
  /** Code 2512: childcare by others, per child under 14, at most. */
  childcare: Cited<number>;
  /** Code 2512a: looking after your own children, per child under 14. */
  ownChildcare: Cited<number>;
  /** Code 2520: both spouses work, at most, and never more than the lower income. */
  twoEarner: Cited<number>;
  /** Code 2566: still working after the reference age, at most, and never more than the earnings. */
  workingPensioner: Cited<number>;
  /** Code 2565 a: only the part above this share of the income, in basis points. */
  medicalThresholdBp: Cited<number>;
  /** Code 2570 a: donations, at most this share of the net income (2400), in basis points. */
  donationsMaxBp: Cited<number>;
  /** Code 2570 b: political parties, at most. */
  party: Cited<number>;
  /** Code 2581: professional training, at most, per person. */
  training: Cited<number>;
  /** The modest income deduction: [net taxable income up to, deduction], none above the last. */
  modestIncome: Cited<readonly (readonly [number, number])[]>;
  /** The deduction of an AVS pensioner living alone: the same shape, under a wealth of so much. */
  pensionerAlone: Cited<{ wealthUnder: number; steps: readonly (readonly [number, number])[] }>;
  /** The tax cut (abattement) of couples and of those living with children they provide for. */
  taxCut: Cited<{ shareBp: number; min: number; max: number }>;
  /** Taken off the canton's income tax per child, after the cut. */
  childRebate: Cited<number>;
  /** The least the canton's income tax can be. */
  minimumTax: Cited<number>;
  /** Code 3900: the deduction from wealth. */
  wealthDeduction: Cited<{ family: number; other: number }>;
  /** The communal personal tax, per household or person. */
  personalTax: Cited<number>;
}

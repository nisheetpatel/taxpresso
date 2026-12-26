// The deduction amounts of one Solothurn tax year, as the engine reads them. Money in centimes, rates
// in basis points (1 % = 100). The year's values, with their citations, are in ./<year>/amounts.ts.
import type { Cited, MealAmounts, Pillar3aAmounts } from '@taxpresso/rules-ch';

export interface SoAmounts {
  /** Travel to work: at most this a year (StG § 33 Abs. 1 Bst. a). */
  commuteMax: Cited<number>;
  /** A bicycle, a moped or a motorbike with a yellow plate: up to this a year. */
  commuteBike: Cited<number>;
  /** A car or motorbike when public transport can't be used: centimes per km. */
  commuteKm: Cited<{ car: number; motorbike: number }>;
  /** Meals away from home: per day and per year; half when the employer pays part (box G). */
  meals: Cited<MealAmounts>;
  /** The other professional costs of the main job: a share of the net salary. */
  professionalFlat: Cited<{ rateBp: number; min: number; max: number }>;
  /** A side job (Nebenerwerb): a share of its gross pay, between a minimum and a maximum. */
  sideJobFlat: Cited<{ rateBp: number; min: number; max: number }>;
  /** Pillar 3a: the federal limits, which StG § 41 Abs. 1 Bst. i takes over. */
  pillar3a: Cited<Pillar3aAmounts>;
  /**
   * Insurance premiums and savings interest (§ 41 Abs. 2 and 3): at most `married` or `other`, more
   * per child, all of it half as much again (`raiseBp`) for whoever pays nothing into the 2nd pillar
   * or pillar 3a.
   */
  insurance: Cited<{ married: number; other: number; perChild: number; raiseBp: number }>;
  /** Both spouses earn (§ 41 Abs. 1 Bst. c): this, off the lower earned income. */
  twoEarner: Cited<number>;
  /** Private debt interest: up to the gross income from wealth plus this (§ 41 Abs. 1 Bst. a). */
  debtInterestExtra: Cited<number>;
  /** Medical costs: only the part above this share of the net income (§ 41 Abs. 1 Bst. k). */
  medicalThresholdBp: Cited<number>;
  /** Donations: at least so much in the year, at most this share of the income after §§ 33 to 41. */
  donations: Cited<{ min: number; shareBp: number }>;
  /** Political parties: at most this per return (§ 41 Abs. 1 Bst. n). */
  partyMax: Cited<number>;
  /** Childcare (§ 41 Abs. 1 Bst. d): at most this per child under 14. */
  childcare: Cited<number>;
  /** Professional training (§ 41 Abs. 1 Bst. p): at most this a year. */
  trainingMax: Cited<number>;
  /** Child deduction (§ 43 Abs. 1 Bst. a). */
  child: Cited<number>;
  /**
   * Pensioners with a low income (§ 43 Abs. 1 Bst. f): what the net income falls short of `couple`
   * (the people of § 44 Abs. 2) or `other`, at most `max`.
   */
  pensioner: Cited<{ couple: number; other: number; max: number }>;
  /** Off the wealth (§ 71): couples and single parents, others, per child. */
  wealthFree: Cited<{ family: number; other: number; perChild: number }>;
  /** Those amounts count twice for pensioners with a low income whose wealth is at most this. */
  wealthFreeDoubledTo: Cited<number>;
}

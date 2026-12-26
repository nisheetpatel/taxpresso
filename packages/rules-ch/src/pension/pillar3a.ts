// Pillar 3a for tax year 2026. Source: ch-2026-ifd-instructions-personnes-physiques (Form. 2a,
// période fiscale 2026). The same limits apply to the cantonal tax (federal harmonization).
import type { Cited } from '../core/cited.js';

export const PILLAR3A_2026: Cited<{
  /** With a pension fund (2nd pillar). */
  capWithPensionFund: number;
  /** Without a pension fund: 20 % of earned income, at most this. */
  capWithoutPensionFund: number;
  shareWithoutPensionFundBp: number;
}> = {
  source: 'ch-2026-ifd-instructions-personnes-physiques p. 7 (chiffre 13)',
  value: {
    capWithPensionFund: 725_800,
    capWithoutPensionFund: 3_628_800,
    shareWithoutPensionFundBp: 2000,
  },
};

/** Facts the 3a card states, each with where it is written. */
export const PILLAR3A_2026_FACTS = {
  paidInYearOnly: 'ch-2026-ifd-instructions-personnes-physiques p. 7',
  payoutsTaxable: 'ch-2026-ifd-instructions-personnes-physiques p. 3',
  catchUpFrom2026: 'ch-2026-ifd-instructions-personnes-physiques p. 8',
} as const;

/**
 * Who may pay into 3a: "les salariés et les indépendants", so someone with an earned income in the
 * year; in a couple, each on their own ("lorsque les deux époux exercent une activité lucrative").
 */
export const PILLAR3A_WHO = {
  earnedIncome: 'ch-na-law-opp3 p. 6 (art. 7 al. 1)',
  bothSpouses: 'ch-na-law-opp3 p. 6 (art. 7 al. 2)',
  /** Still working after the reference age: at most five years more. */
  afterReferenceAge: 'ch-na-law-opp3 p. 6 (art. 7 al. 3)',
  /** The year the work ends: the full contribution. */
  yearWorkEnds: 'ch-na-law-opp3 p. 6 (art. 7 al. 4)',
} as const;

/**
 * The yearly salary from one employer above which the pension fund (2nd pillar) is compulsory, in
 * centimes: "supérieur à 22 680 francs", in force since 1 January 2025. At or under it most people
 * have none, though an employer may insure them all the same.
 */
export const LPP_ENTRY_SALARY: Cited<number> = {
  value: 2_268_000,
  source: 'ch-na-law-lpp p. 1 (art. 2 al. 1), p. 3 (art. 7 al. 1)',
};

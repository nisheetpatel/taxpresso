// Rules of the Neuchâtel texts that carry no yearly amount, with their pages: the tax law (LCdir, as
// in force on 1 January 2026), its regulation (RELCdir, in force on 27 May 2025) and the guides.
import type { Cited } from '@taxpresso/rules-ch';

const LAW = 'ne-na-law-lcdir';
const RULES = 'ne-na-law-relcdir';
const GUIDE = 'ne-2025-guide-instructions-generales-pp';

/** Taxable income in whole CHF 100 (art. 40bquater al. 4), taxable wealth in whole CHF 1,000 (art. 53 al. 4). */
export function amountSteps(): Cited<{ income: number; wealth: number }> {
  return {
    value: { income: 10_000, wealth: 100_000 },
    source: `${LAW} art. 40bquater al. 4 (p. 29), art. 53 al. 4 (p. 33)`,
  };
}

/** Vehicles count at their market value, rounded down to whole CHF 1,000 (guide p. 34). */
export function vehicleStep(): Cited<number> {
  return { value: 100_000, source: `${GUIDE} p. 34 (chiffre 5.3)` };
}

/**
 * Married couples living together, and widowed, separated, divorced or single taxpayers who live
 * with children (or needy people) whose upkeep they mainly bear, pay the rate of 52 % of their
 * income and of their wealth (LCdir art. 40bquater al. 3, art. 53 al. 3; guide p. 51, "splitting").
 * The same households have the larger deduction for a modest income (art. 38 al. 1).
 */
export function familyRate(): Cited<null> {
  return {
    value: null,
    source: `${LAW} art. 40bquater al. 3 (p. 29), art. 53 al. 3 (p. 33), art. 38 al. 1 (p. 21); ${GUIDE} p. 51 (Splitting)`,
  };
}

/**
 * Children at your charge: minors, or in apprenticeship or studies, whose upkeep you bear; the
 * situation and the ages completed at the end of the tax period decide (LCdir art. 39d; guide
 * p. 47).
 */
export function childrenAtCharge(): Cited<null> {
  return {
    value: null,
    source: `${LAW} art. 39d al. 1 and 2 (p. 24); ${GUIDE} p. 47 (chiffre 7.2)`,
  };
}

/**
 * Parents taxed apart. Who pays maintenance for the children deducts it and has no child deduction
 * (LCdir art. 36 al. 1 let. c, art. 39d al. 3); who receives it is taxed on it (art. 26 let. f). When the
 * children live in turn with both parents alike and nobody pays maintenance, the child deduction is
 * split as their ratified agreement says, or else in half, and the rate of 52 % goes to the parent
 * with the higher net income (RELCdir art. 4).
 */
export function sharedCustody(): Cited<null> {
  return {
    value: null,
    source: `${RULES} art. 4 (p. 1 and 2); ${LAW} art. 26 let. f (p. 15), art. 36 al. 1 let. c (p. 19), art. 39d al. 3 and 4 (p. 24)`,
  };
}

/**
 * The cantonal and the communal tax are the base tax of the same scale, each times its own
 * coefficient, the same for income and wealth (LCdir art. 3, art. 266 to 268).
 */
export function coefficientRule(): Cited<null> {
  return {
    value: null,
    source: `${LAW} art. 3 (p. 2), art. 266 and 267 (p. 96), art. 268 (p. 97); ${GUIDE} p. 51`,
  };
}

/**
 * The contribution the recognised churches ask for is voluntary; the canton collects it for them.
 * It is not a tax and can't be deducted (ne-2026-tariff-afc-feuille-cantonale p. 25; guide p. 13).
 */
export function churchContribution(): Cited<null> {
  return {
    value: null,
    source: `ne-2026-tariff-afc-feuille-cantonale p. 25 (Contribution ecclésiastique volontaire); ${GUIDE} p. 13`,
  };
}

/** A move between Neuchâtel communes splits the communal tax by the time in each (guide p. 10). */
export function communeMove(): Cited<null> {
  return { value: null, source: `${GUIDE} p. 10 (Changement de commune)` };
}

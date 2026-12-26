// Rules of the Jura texts that carry no yearly amount, with their pages: the tax law (LI) and the
// 2025 guide, where it shows how families are taxed.
import type { Cited } from '@taxpresso/rules-ch';

const LAW = 'ju-2026-law-li';
const GUIDE = 'ju-2025-guide-general';

const rule = (source: string) => (): Cited<null> => ({ value: null, source });

/** Taxable income in whole CHF 100, taxable wealth in whole CHF 1,000. */
export const amountSteps = (): Cited<{ income: number; wealth: number }> => ({
  value: { income: 10_000, wealth: 100_000 },
  source: `${LAW} art. 150 (p. 81); ju-2026-tariff p. 1 to 3`,
});

/**
 * The family scale: married couples living together, and widowed, separated, divorced or single
 * people who keep house alone with children they mainly support. Unmarried parents who live together
 * pay the scale of a person alone (guide p. 10 and 11).
 */
export const familyScale = rule(`${LAW} art. 35 al. 1 (p. 25); ${GUIDE} p. 10`);

/** Children at charge: up to 18, or in an apprenticeship or studies; the year's end decides. */
export const childrenAtCharge = rule(
  `${LAW} art. 34 al. 1 let. d, al. 2 (p. 23 and 24); ${GUIDE} p. 35 (code 620)`,
);

/**
 * Parents taxed apart who both have parental authority. Without child support, each has half of the
 * child deduction (620), of the child's part of the insurance maximum (525) and of the childcare
 * maximum (555); with it, the one who deducts the support has none of them (LI art. 34 al. 3).
 */
export const sharedCustody = rule(`${LAW} art. 34 al. 3 (p. 24); ${GUIDE} p. 11 to 13`);

/**
 * Without child support, the family scale goes to the parent the child mainly lives with; in
 * alternating custody, to the one with the lower net income II (590). So does the federal one.
 */
export const alternatingCustody = rule(`${GUIDE} p. 12; ${LAW} art. 35 al. 1bis (p. 25)`);

/** The commune of 31 December taxes the whole year, also after a move inside Switzerland. */
export const communeMove = rule(`${GUIDE} p. 13 (ch. 2)`);

/** The unit tax times the State's and the commune's quotité (LI art. 2, art. 106). */
export const communalTax = rule(`${LAW} art. 2 (p. 1), art. 106 al. 1 (p. 63)`);

/** The church tax, for members of the Catholic and the Reformed church, in percent of the State's. */
export const churchTax = rule(`ju-2026-communal-rates p. 1 to 3; ${GUIDE} p. 49`);

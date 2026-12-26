// Rules of the Valais tax law (loi fiscale, RS 642.1) whose figures, if any, are not in the canton's
// yearly table, with where the 2025 guide explains them. The law is cited in the text in force on
// 1 January 2026 (vs-2026-law-loi-fiscale: the page of the PDF, printed at its foot).
import type { Cited } from '@taxpresso/rules-ch';

const LAW = 'vs-2026-law-loi-fiscale';
const GUIDE = 'vs-2025-guide-declaration';
const FORM = 'vs-2025-form-personnes-physiques';

const rule = (source: string): Cited<null> => ({ value: null, source });

/**
 * Spouses' income and wealth are added together; a minor child's with the parents, but for the
 * child's own earnings (art. 6 and 6a).
 */
export const FAMILY_TAXATION = rule(`${LAW} art. 6 and 6a (p. 5); ${GUIDE} p. 11`);

/**
 * The salary of 310 is the net salary, after AVS, AI, APG, AC, AANP and pension fund contributions
 * (art. 29 al. 1 let. d and e): box 11 of the certificate, after the buy-ins of box 10.2; 2100 takes
 * what is not already deducted.
 */
export const SALARY = rule(
  `${LAW} art. 29 al. 1 let. d and e (p. 24); ${GUIDE} p. 13 and 31; ${FORM} p. 2 and 3 (codes 310 and 2100)`,
);

/** Professional costs of employees (art. 22): annex 5. */
export const PROFESSIONAL = rule(
  `${LAW} art. 22 (p. 20); ${GUIDE} p. 27 to 30; ${FORM} p. 11 (annexe 5)`,
);

/**
 * The child deduction: each minor child, or child in apprenticeship or studies, whose upkeep you
 * provide, as things are at the end of the year; parents taxed apart with joint parental authority
 * and no child support have half each (art. 31 al. 1 let. b ch. 7, al. 2).
 */
export const CHILDREN = rule(`${LAW} art. 31 al. 1 let. b and al. 2 (p. 26 to 28); ${GUIDE} p. 33`);

/**
 * The tax cut (abattement) and who has none: spouses, and widowed, separated, divorced or single
 * people living with children whose upkeep they mainly provide; half of it for parents sharing the
 * child deduction; none for a couple living together without being married (art. 32 al. 3 let. a and
 * c; the commune's the same, art. 178 al. 3).
 */
export const TAX_CUT = rule(
  `${LAW} art. 32 al. 3 let. a and c (p. 30), art. 178 al. 3 let. a and c (p. 103); ${GUIDE} p. 40 and 41`,
);

/** The canton's income tax: the scale of annex 1 as indexed, fractions under CHF 100 dropped. */
export const CANTONAL_TAX = rule(
  `${LAW} art. 32 al. 1, 2 and 4 (p. 28 to 30) and annexe 1 (p. 204)`,
);

/** The commune's income tax: the communes' scale as each indexes it, times its coefficient. */
export const COMMUNAL_TAX = rule(
  `${LAW} art. 175 and 176 (p. 101 and 102), art. 178 (p. 102 to 104)`,
);

/** Wealth: assets less debts, at the end of the year (art. 50 to 59, 66). */
export const WEALTH = rule(
  `${LAW} art. 55, 56 and 58 (p. 39 and 40), art. 66 (p. 45); ${GUIDE} p. 44 to 47; ${FORM} p. 4`,
);

/** The wealth tax: the rate of the class on the whole wealth, in whole CHF 1'000; the commune's too. */
export const WEALTH_TAX = rule(`${LAW} art. 60 (p. 41 and 42), art. 179 (p. 104)`);

/** The personal tax: one for spouses, none for those without income or wealth. */
export const PERSONAL_TAX = rule(`${LAW} art. 177 (p. 102)`);

/**
 * The church tax (impôt de culte): a commune may levy one to pay what it gives the parishes, in
 * percent of its own tax on income and wealth; who is not a member of a recognised church (Roman
 * Catholic, Evangelical Reformed) is exempt, and a couple of whom one is pays half of it.
 */
export const CHURCH_TAX = rule(
  'vs-na-law-lree art. 3 al. 1 (p. 2), art. 13 al. 3 and art. 14 al. 1 to 3 (p. 5 and 6); vs-2026-afc-feuille-cantonale p. 30',
);

/**
 * The limit on the wealth tax (ordonnance RS 642.300, art. 2): when the cantonal and communal taxes
 * on the wealth and on its net yield pass a fifth of the net taxable income, what passes half of
 * that yield is taken off, less CHF 5'000 for the canton and 5'000 for the communes. The tax office
 * works it out; Taxpresso checks whether it could apply and then computes no tax.
 */
export const WEALTH_LIMIT: Cited<{ shareBp: number; yieldBp: number; franchise: number }> = {
  value: { shareBp: 2_000, yieldBp: 5_000, franchise: 1_000_000 },
  source: `vs-na-law-ordonnance-confiscatoire art. 2 (p. 1); ${GUIDE} p. 48`,
};

/** For the sources test. */
export const VS_RULES: readonly Cited<unknown>[] = [
  FAMILY_TAXATION,
  SALARY,
  PROFESSIONAL,
  CHILDREN,
  TAX_CUT,
  CANTONAL_TAX,
  COMMUNAL_TAX,
  WEALTH,
  WEALTH_TAX,
  PERSONAL_TAX,
  CHURCH_TAX,
  WEALTH_LIMIT,
];

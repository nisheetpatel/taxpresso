// Rules of the Solothurn law whose text sets no figure of the year, each with where it is written.
import type { Cited } from '@taxpresso/rules-ch';

const LAW = 'so-2026-law-steuergesetz';
const VV = 'so-2026-law-vollzugsverordnung';

/**
 * The law's tariffs give the whole State tax (ganze Steuer); the canton, the commune and the church
 * each levy their Steuerfuss in percent of it (§ 5 Abs. 1 and 2, § 253 Abs. 1).
 */
export const MULTIPLIERS: Cited<null> = {
  value: null,
  source: `${LAW} § 5 Abs. 1 and 2 (p. 2), § 253 Abs. 1 (p. 95)`,
};

/**
 * The rate of an income goes to seven decimals (VVStG § 4 Abs. 1). How the taxes themselves are
 * rounded is in no document Taxpresso has: each is taken to 5 centimes, and the result says so.
 */
export const TAX_ROUNDING: Cited<number> = {
  value: 5,
  source: `${VV} § 4 Abs. 1 (p. 2: Steuersätze auf sieben Dezimalstellen)`,
};

/**
 * The rate of the income divided by 1.9 (§ 44 Abs. 2): couples; widowed, separated, divorced and
 * single taxpayers who live with children they have the child deduction for and mainly bear their
 * upkeep. The situation at the end of the year decides (Abs. 4); a child lives with you when it has
 * its home in your household (VVStG § 26).
 */
export const DIVISOR_RULE: Cited<null> = {
  value: null,
  source: `${LAW} § 44 Abs. 2 and 4 (p. 24); ${VV} § 26 (p. 6)`,
};

/**
 * Parents not taxed together (§ 43 Abs. 1 Bst. a): the parent who pays deductible child support has
 * no child deduction, the other has all of it; with joint parental authority and no such support each
 * has half; for a child of age, the parent who mainly bears its upkeep has it.
 */
export const SHARED_CHILDREN: Cited<null> = {
  value: null,
  source: `${LAW} § 43 Abs. 1 Bst. a (p. 23)`,
};

/**
 * The church tax: each parish levies its Steuerfuss on its members; a family of several confessions
 * shares it between the spouses and the children under 16 (§ 249 Abs. 3 to 4bis), as it stands at
 * the end of the year (VVStG § 70 Abs. 1).
 */
export const CHURCH_RULE: Cited<null> = {
  value: null,
  source: `${LAW} § 249 Abs. 1 and 3 to 4bis (p. 93); ${VV} § 70 Abs. 1 (p. 18)`,
};

/**
 * The personal tax (Personalsteuer): 30 francs for each adult, spouses each their own, in full for
 * part of a year (§ 73, VVStG § 37); the commune of residence levies its own (§ 250 Abs. 3).
 */
export const PERSONAL_RULE: Cited<null> = {
  value: null,
  source: `${LAW} § 73 (p. 34), § 250 Abs. 3 (p. 94); ${VV} § 37 (p. 9)`,
};

// Rules of the Thurgau texts that carry no yearly amount, with their pages: the tax law (StG, RB
// 640.1), its ordinance (StV, RB 640.11), the ordinance on professional costs (BKV, RB 640.21) and the
// tax office's practice (Thurgauer Steuerpraxis, StP, the edition of September 2026).
import type { Cited } from '@taxpresso/rules-ch';

const LAW = 'tg-na-law-steuergesetz';
const ORD = 'tg-na-law-steuerverordnung';
const BKV = 'tg-na-law-berufskostenverordnung';
const rule = (source: string): Cited<null> => ({ value: null, source });

/**
 * The einfache Steuer (the tax of the tariffs, at 100 percent) times the multipliers set every year:
 * the canton's, the commune's with its schools', and, for its members, the church's (StG § 6, § 222;
 * StP 37 Nr. 1 ch. 4: "Wird diese einfache Steuer mit dem Gesamtsteuerfuss ... vervielfacht").
 */
export const multipliedTax = rule(
  `${LAW} § 6 (p. 2) and § 222 (p. 80); tg-na-stp-37-1-einkommenssteuer (4.1, 4.2); tg-na-stp-53-1-vermoegenssteuer-berechnung (2.)`,
);

/**
 * The tax is computed on the taxable income in whole hundreds of francs: the annex of the year has
 * a row for every 100 francs, and works out its last example with them (p. 94). The step in centimes.
 */
export const tariffRounding: Cited<{ income: number }> = {
  value: { income: 10_000 },
  source: 'tg-2026-tariff-einfache-steuer p. 1 and 94',
};

/**
 * Vollsplitting: spouses in ungetrennter Ehe, and widowed, separated, divorced and single taxpayers
 * who live with children or people in need and mainly bear their upkeep, pay the rate of half their
 * taxable income (StG § 37 Abs. 2); the situation at the end of the year counts.
 */
export const splittingRule = rule(
  `${LAW} § 37 Abs. 2 (p. 21); tg-na-stp-37-1-einkommenssteuer (2., 3.)`,
);

/**
 * The child deduction: for each child not taxed on its own, in training or unable to work, whose
 * upkeep you bear; more from the 16th and from the 20th birthday while in training, up to the 26th
 * (StG § 36 Abs. 2 Ziff. 1); from 26 on, still in training or unable to work, the first amount
 * (StP 36 Nr. 1 ch. 4.2.1).
 */
export const childRule = rule(
  `${LAW} § 36 Abs. 2 Ziff. 1 (p. 20); tg-na-stp-36-1-sozialabzuege (4.2.1); tg-na-stp-36-2-kinderabzuege`,
);

/**
 * Joint parental authority of parents taxed apart, a minor child: the deduction goes to the one who
 * receives child support for it (StG § 36 Abs. 7). Without support, living together, to the one who
 * pays more for it; living apart, half each in alternating custody, else to the one it lives with
 * (StV § 12a Abs. 1 and 2). The wealth deduction follows (Abs. 3), and so do the insurance maximum
 * (StP 34 Nr. 19 ch. 4.2.1) and the tax credit (StV § 46b Abs. 4).
 */
export const sharedCustody = rule(
  `${LAW} § 36 Abs. 7 (p. 21); ${ORD} § 12a (p. 7) and § 46b Abs. 4 (p. 19); tg-na-stp-36-6-getrennte-eltern; tg-na-stp-34-19-versicherungspraemien (4.2.1); tg-na-stp-37-1-einkommenssteuer (3.2, 3.3)`,
);

/** The family situation at the end of the tax year decides the social deductions. */
export const familySituation = rule(`${LAW} § 36 Abs. 3 (p. 20) and § 53 Abs. 2 (p. 25)`);

/**
 * The commune where you live at the end of the year taxes the whole year, after a move from another
 * Thurgau commune or from another canton too (StP 55 Nr. 2 ch. 1.1 to 1.3).
 */
export const communeAtYearEnd = rule('tg-na-stp-55-2-unterjaehrig (1.1 to 1.3)');

/**
 * The church tax: the Evangelical and the Roman Catholic churches levy a multiplier on the einfache
 * Steuer of their members (StG § 6, § 222). In a mixed marriage each church takes half; with one
 * member, half of it is owed to that church (StV § 56); membership counts at the end of the period
 * (§ 55). The rate where you live is in the Federal Tax Administration's calculator.
 */
export const churchRule = rule(
  `${LAW} § 6 (p. 2) and § 222 (p. 80); ${ORD} § 55 and § 56 (p. 23); tg-na-stp-222-1-gemeindesteuern; ch-na-simulateur-fiscal (Thurgau, 2026: church multipliers by commune)`,
);

/**
 * Childcare: by third parties, for a child under 14 who lives with you, because you work, train or
 * cannot work; not more than the lower earned income less its professional costs (StP 34 Nr. 24).
 */
export const childcareRule = rule(
  `${LAW} § 34 Abs. 1 Ziff. 13 (p. 19); ${ORD} § 11c (p. 7); tg-na-stp-34-24-drittbetreuung`,
);

/**
 * Other professional costs: the flat amount is a share of the net salary (BKV § 4a); higher actual
 * costs instead, on proof (StG § 29 Abs. 2). It is cut for work during part of the year or part time
 * (BKV § 5).
 */
export const otherCostsRule = rule(
  `${LAW} § 29 Abs. 2 (p. 16); ${BKV} § 4a and § 5 (p. 3); tg-na-stp-29-7-uebrige-berufskosten`,
);

/**
 * A side job: a flat share of its net income, between a minimum and a maximum, and never more than
 * the income itself; higher costs on proof (BKV § 4b; StP 29 Nr. 18).
 */
export const sideJobRule = rule(`${BKV} § 4b (p. 3); tg-na-stp-29-18-nebenerwerb`);

/**
 * Pension fund buy-ins taken from the salary are already off the net salary (box 11); those paid
 * directly are deducted apart (StP 34 Nr. 13 ch. 1).
 */
export const buyInRule = rule(
  `${LAW} § 34 Abs. 1 Ziff. 6 (p. 18); tg-na-stp-34-13-saeulen-1-und-2 (1.)`,
);

/**
 * The tax credit for minor children: from the tax of the canton, the commune and the church, never
 * more than it, and not carried over (StG § 188a Abs. 2 and 3; StP 188a Nr. 2).
 */
export const creditRule = rule(
  `${LAW} § 188a Abs. 2 and 3 (p. 67); ${ORD} § 46b (p. 19); tg-na-stp-188a-2-steuergutschrift`,
);

/**
 * The taxes on income and wealth of a year whose einfache Steuer is under this amount are not
 * collected (StV § 48 Abs. 1, "Bezugslimiten"), in centimes.
 */
export const leastCollected: Cited<{ simpleTax: number }> = {
  value: { simpleTax: 3_000 },
  source: `${ORD} § 48 Abs. 1 (p. 20)`,
};

/** For the sources test: every rule of this module. */
export const LAW_RULES: readonly Cited<unknown>[] = [
  multipliedTax,
  tariffRounding,
  splittingRule,
  childRule,
  sharedCustody,
  familySituation,
  communeAtYearEnd,
  churchRule,
  childcareRule,
  otherCostsRule,
  sideJobRule,
  buyInRule,
  creditRule,
  leastCollected,
];

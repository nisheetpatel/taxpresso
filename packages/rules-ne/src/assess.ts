// From the lines of the return to the taxes: the second half of the engine, and the part the guide's
// examples check on their own (ne-2025-guide-instructions-generales-pp p. 52 and 53, from the taxable
// income and wealth).
//
// Income, in the order of the form (guide p. 16): the income lines (5.5) less the deductions 6.1 to
// 6.14 are the net income 1 (6.16); less the medical costs and donations (6.17, 6.18), the net
// income 2 (6.19); less the social deductions (7.1, 7.2), the taxable income (11). Wealth: the
// assets less the debts (6.16) are the taxable wealth (11). The tax counts whole CHF 100 of income
// and whole CHF 1,000 of wealth (LCdir art. 40bquater al. 4, art. 53 al. 4).
//
// Taxes (LCdir art. 3, 40bquater, 53, 266 to 268): the scales give the base tax (impôt de base) on
// the taxable income and wealth, at the rate of 52 % of them for married couples and single
// parents; the canton levies its coefficient on each base tax, the commune its own, the same for
// both. The rebate of 200 francs per child (art. 40c) comes off the cantonal tax on income.
import {
  chf,
  daysText,
  decimals,
  forDaysTax,
  round5,
  roundTo,
  text as t,
  Trace,
  type Cited,
  type PartYearRun,
  type TextLang,
} from '@taxpresso/rules-ch';
import { communeByRef, type NeCommune } from './communes.js';
import { amountSteps, coefficientRule, familyRate } from './law.js';
import { neParamsFor, type NeTaxYear } from './params.js';
import { NE_PART_YEAR } from './part-year.js';
import {
  ASSETS,
  COSTS,
  DEBTS,
  DEDUCTIONS,
  INCOME,
  rubric,
  SOCIAL,
  wealthRubric,
} from './rubrics.js';
import { baseTax, rateAmount, rateOf, rounded, taxAt } from './tariff.js';
import type {
  CommuneRef,
  Item,
  ItemAmount,
  Line,
  NeIccResult,
  NeReturnLines,
  NeTaxResult,
  Text,
} from './types.js';

export class NeInputError extends Error {}

/** A fact the household has not given, or a case the documents leave open: the result says which. */
export class NeUnsupported extends Error {
  constructor(readonly note: Text) {
    super(note.en);
  }
}

const NB = '\u00a0';
const GUIDE = 'ne-2025-guide-instructions-generales-pp';
const FORM = `${GUIDE} p. 16`;
/** The income of both spouses is added up (LCdir art. 10). */
const GROSS = `ne-na-law-lcdir art. 10 (p. 5); ${FORM} (chiffre 5.5)`;
const SUMMARY = `${FORM} (chiffre 6.16)`;
const AFTER_COSTS = `${FORM} (chiffre 6.19)`;
const TAXABLE = `${FORM} (chiffre 11)`;

/** Hundredths of a percent as a percentage: 12400 -> "124 %", 6500 -> "65 %". */
export const pc = (hundredths: number, lang: TextLang) =>
  `${decimals(String(hundredths / 100), lang)}${NB}%`;
/** Ten-thousandths of a percent: 89819 -> "8.9819 %". */
export const rateText = (rate: number, lang: TextLang) =>
  `${decimals((rate / 10_000).toFixed(4), lang)}${NB}%`;

export interface NeAssessInput {
  taxYear: NeTaxYear;
  /** The commune of residence on 31 December, by its BFS number, name or slug. */
  commune: string | number;
  /** A married couple, or a single parent living with their children: the rate of 52 %. */
  family: boolean;
  /** Documents that say how the household was found to be a family (shared custody, children). */
  familySources?: readonly string[];
  /** The children the rebate counts: 1 each, 0.5 when their upkeep is shared (art. 40c). */
  rebateChildren?: number;
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<NeTaxResult>;
}

/** An amount as printed, as an item with its line's label. */
function asItem(item: Item | ItemAmount, wealth: boolean): Item {
  if ('label' in item) return item;
  const r = wealth ? wealthRubric(item.code) : rubric(item.code);
  if (!r) throw new NeInputError(`Unknown ${wealth ? 'wealth ' : ''}line code ${item.code}.`);
  return {
    code: item.code,
    person: item.person,
    amount: item.amount,
    label: r.label,
    how: t('As given.', 'Tel que donné.', 'Wie angegeben.', 'Come indicato.'),
    sources: [r.source],
  };
}
export const asIncomeItem = (i: Item | ItemAmount) => asItem(i, false);
export const asWealthItem = (i: Item | ItemAmount) => asItem(i, true);

const sum = (items: readonly { amount: number }[]) => items.reduce((s, i) => s + i.amount, 0);
const of = (items: readonly Item[], codes: Set<string>) => items.filter((i) => codes.has(i.code));

/** The subtotals of the form, from the items so far (the later sections may still be empty). */
export function subtotals(items: readonly { code: string; amount: number }[]) {
  const pick = (codes: Set<string>) => items.filter((i) => codes.has(i.code));
  const gross = sum(pick(INCOME));
  const net = gross + sum(pick(DEDUCTIONS));
  const afterCosts = net + sum(pick(COSTS));
  const beforeRounding = afterCosts + sum(pick(SOCIAL));
  return { gross, net, afterCosts, beforeRounding };
}

function only(items: readonly Item[], groups: readonly Set<string>[], what: string) {
  const unknown = items.filter((i) => !groups.some((g) => g.has(i.code)));
  if (unknown.length) {
    throw new NeInputError(`Not ${what}: ${unknown.map((i) => i.code).join(', ')}.`);
  }
}

/** The commune of a year, or an input error. */
export function communeOf(taxYear: NeTaxYear, ref: string | number): NeCommune {
  const c = communeByRef(taxYear, ref);
  if (!c) throw new NeInputError(`Unknown Neuchâtel commune for ${taxYear}: ${ref}.`);
  return c;
}

/** The commune reference of a result: its number, its name and the coefficient applied. */
export function communeRef(taxYear: NeTaxYear, ref: string | number): CommuneRef {
  const c = communeOf(taxYear, ref);
  return { bfs: c.bfs, name: c.name, rate: c.rate };
}

/** The lines of the return and its totals down to the taxable income and wealth (11). */
export function formLines(
  input: Pick<NeAssessInput, 'incomeItems' | 'wealthItems'>,
): NeReturnLines {
  const items = input.incomeItems.map(asIncomeItem);
  const wealthItems = input.wealthItems.map(asWealthItem);
  only(items, [INCOME, DEDUCTIONS, COSTS, SOCIAL], 'an income line');
  only(wealthItems, [ASSETS, DEBTS], 'a wealth line');
  const steps = amountSteps();
  const s = subtotals(items);
  const incomeLines = of(items, INCOME);
  const deductionLines = of(items, DEDUCTIONS);
  const n = incomeLines.length;
  const grossIncome = new Trace()
    .src(GROSS)
    .from(...incomeLines)
    .line(
      s.gross,
      t('Total income', 'Total du revenu', 'Total der Einkünfte', 'Totale dei redditi'),
      t(
        `The ${n} income line${n === 1 ? '' : 's'} added up: ${chf(s.gross)}.`,
        `Lignes de revenu additionnées (${n})${NB}: ${chf(s.gross)}.`,
        `Zusammengezählt (${n} Einkommenszeile${n === 1 ? '' : 'n'}): ${chf(s.gross)}.`,
        `Somma di ${n} rig${n === 1 ? 'a' : 'he'} di reddito: ${chf(s.gross)}.`,
      ),
    );
  const deducted = chf(-sum(deductionLines));
  const netIncome = new Trace()
    .src(SUMMARY)
    .from(grossIncome, ...deductionLines)
    .line(
      s.net,
      t(
        'Net income (revenu net 1, 6.16)',
        'Revenu net 1 (6.16)',
        'Nettoeinkommen (revenu net 1, 6.16)',
        'Reddito netto (revenu net 1, 6.16)',
      ),
      t(
        `Total income less the costs and general deductions (${deducted}): ${chf(s.net)}.`,
        `Total du revenu moins les déductions 6.1 à 6.14 (${deducted})${NB}: ${chf(s.net)}.`,
        `Total der Einkünfte minus Kosten und allgemeine Abzüge (${deducted}): ${chf(s.net)}.`,
        `Totale dei redditi meno le spese e le deduzioni generali (${deducted}): ${chf(s.net)}.`,
      ),
    );
  const costLines = of(items, COSTS);
  const costs = chf(-sum(costLines));
  const incomeAfterCosts = new Trace()
    .src(AFTER_COSTS)
    .from(netIncome, ...costLines)
    .line(
      s.afterCosts,
      t(
        'Net income less medical costs and donations (revenu net 2, 6.19)',
        'Revenu net 2, moins frais médicaux et dons (6.19)',
        'Nettoeinkommen minus Krankheitskosten und Spenden (revenu net 2, 6.19)',
        'Reddito netto meno spese di malattia e donazioni (revenu net 2, 6.19)',
      ),
      t(
        `${chf(s.net)} less the medical costs and donations (${costs}): ${chf(s.afterCosts)}.`,
        `${chf(s.net)} moins les frais médicaux et les dons (${costs})${NB}: ${chf(s.afterCosts)}.`,
        `${chf(s.net)} minus Krankheitskosten und Spenden (${costs}): ${chf(s.afterCosts)}.`,
        `${chf(s.net)} meno le spese di malattia e le donazioni (${costs}): ${chf(s.afterCosts)}.`,
      ),
    );
  const socialLines = of(items, SOCIAL);
  const social = chf(-sum(socialLines));
  const trTaxable = new Trace().src(TAXABLE).from(incomeAfterCosts, ...socialLines);
  const unitIncome = trTaxable.p(steps).income;
  const taxable = Math.floor(Math.max(0, s.beforeRounding) / unitIncome) * unitIncome;
  const taxableIncome = trTaxable.line(
    taxable,
    t(
      'Taxable income (revenu imposable, 11)',
      'Revenu imposable (11)',
      'Steuerbares Einkommen (revenu imposable, 11)',
      'Reddito imponibile (revenu imposable, 11)',
    ),
    t(
      `${chf(s.afterCosts)} less the social deductions (${social}) is ${chf(s.beforeRounding)}; in whole CHF 100, never below zero: ${chf(taxable)}.`,
      `${chf(s.afterCosts)} moins les déductions sociales (${social}) font ${chf(s.beforeRounding)}${NB}; par CHF 100 entiers, jamais négatif${NB}: ${chf(taxable)}.`,
      `${chf(s.afterCosts)} minus die Sozialabzüge (${social}) ergibt ${chf(s.beforeRounding)}; in ganzen CHF 100, nie unter null: ${chf(taxable)}.`,
      `${chf(s.afterCosts)} meno le deduzioni sociali (${social}) dà ${chf(s.beforeRounding)}; in CHF 100 interi, mai sotto zero: ${chf(taxable)}.`,
    ),
  );

  // Wealth.
  const assets = of(wealthItems, ASSETS);
  const debts = of(wealthItems, DEBTS);
  const grossAmount = sum(assets);
  const a = assets.length;
  const grossWealth = new Trace()
    .src(`${FORM} (chiffre 5.5, fortune)`)
    .from(...assets)
    .line(
      grossAmount,
      t('Total wealth', 'Total de la fortune', 'Total Vermögen', 'Totale della sostanza'),
      t(
        `The ${a} asset${a === 1 ? '' : 's'} added up: ${chf(grossAmount)}.`,
        `Eléments de fortune additionnés (${a})${NB}: ${chf(grossAmount)}.`,
        `Zusammengezählt (${a} Vermögenswert${a === 1 ? '' : 'e'}): ${chf(grossAmount)}.`,
        `Somma di ${a} element${a === 1 ? 'o' : 'i'} della sostanza: ${chf(grossAmount)}.`,
      ),
    );
  const netAmount = grossAmount + sum(debts);
  const owed = chf(-sum(debts));
  const netWealth = new Trace()
    .src(`${FORM} (chiffre 6.16, fortune)`)
    .from(grossWealth, ...debts)
    .line(
      netAmount,
      t(
        'Net wealth (fortune nette, 6.16)',
        'Fortune nette (6.16)',
        'Reinvermögen (fortune nette, 6.16)',
        'Sostanza netta (fortune nette, 6.16)',
      ),
      t(
        `Total wealth less the debts (${owed}): ${chf(netAmount)}.`,
        `Total de la fortune moins les dettes (${owed})${NB}: ${chf(netAmount)}.`,
        `Total Vermögen minus die Schulden (${owed}): ${chf(netAmount)}.`,
        `Totale della sostanza meno i debiti (${owed}): ${chf(netAmount)}.`,
      ),
    );
  const trWealth = new Trace().src(TAXABLE).from(netWealth);
  const unitWealth = trWealth.p(steps).wealth;
  const taxableWealthAmount = Math.floor(Math.max(0, netAmount) / unitWealth) * unitWealth;
  const taxableWealth = trWealth.line(
    taxableWealthAmount,
    t(
      'Taxable wealth (fortune imposable, 11)',
      'Fortune imposable (11)',
      'Steuerbares Vermögen (fortune imposable, 11)',
      'Sostanza imponibile (fortune imposable, 11)',
    ),
    t(
      `${chf(netAmount)}, in whole CHF 1,000, never below zero: ${chf(taxableWealthAmount)}.`,
      `${chf(netAmount)}, par CHF 1’000 entiers, jamais négatif${NB}: ${chf(taxableWealthAmount)}.`,
      `${chf(netAmount)}, in ganzen CHF 1,000, nie unter null: ${chf(taxableWealthAmount)}.`,
      `${chf(netAmount)}, in CHF 1,000 interi, mai sotto zero: ${chf(taxableWealthAmount)}.`,
    ),
  );

  return {
    items,
    grossIncome,
    netIncome,
    incomeAfterCosts,
    taxableIncome,
    wealth: { items: wealthItems, grossWealth, netWealth, taxableWealth },
  };
}

const NONE = t('', '', '', '');

export function assess(input: NeAssessInput): NeIccResult {
  const P = neParamsFor(input.taxYear);
  const C = communeOf(input.taxYear, input.commune);
  const form = formLines(input);
  const { taxableIncome } = form;
  const { taxableWealth } = form.wealth;
  const taxable = taxableIncome.amount;

  // The rate: of the income itself, or of 52 % of it; for part of a year, of the full year's
  // (LCdir art. 114 al. 3).
  const run = input.run;
  const rated = run ? run.year.icc!.taxableIncome : taxableIncome;
  const trRate = new Trace().from(rated).src(...(input.familySources ?? []));
  if (run) trRate.src(NE_PART_YEAR.sources.income);
  const scale = trRate.p(P.incomeScale);
  if (input.family) trRate.p(familyRate());
  const share = scale.familyShareBp;
  const rateAt = rateAmount(scale, rated.amount, input.family);
  const exactRate = rateOf(scale, rated.amount, input.family);
  const rate = rounded(exactRate);
  const ofYear = run
    ? t(' of a full year', ' d’une année entière', ' eines ganzen Jahres', ' di un anno intero')
    : NONE;
  const rateIncome = trRate.line(
    rateAt,
    t(
      'Income that sets the rate',
      'Revenu déterminant le taux',
      'Satzbestimmendes Einkommen',
      'Reddito determinante per l’aliquota',
    ),
    input.family
      ? t(
          `Married couple or single parent: the rate of ${pc(share, 'en')} of the taxable income${ofYear.en}, ${chf(rateAt)} (splitting): ${rateText(rate, 'en')}.`,
          `Couple marié ou famille monoparentale${NB}: le taux de ${pc(share, 'fr')} du revenu imposable${ofYear.fr}, ${chf(rateAt)} (splitting)${NB}: ${rateText(rate, 'fr')}.`,
          `Ehepaar oder Einelternfamilie: der Satz von ${pc(share, 'de')} des steuerbaren Einkommens${ofYear.de}, ${chf(rateAt)} (splitting): ${rateText(rate, 'de')}.`,
          `Coppia sposata o famiglia monoparentale: l’aliquota del ${pc(share, 'it')} del reddito imponibile${ofYear.it}, ${chf(rateAt)} (splitting): ${rateText(rate, 'it')}.`,
        )
      : t(
          `The taxable income${run ? ofYear.en : ' itself'}, ${chf(rateAt)}: ${rateText(rate, 'en')}.`,
          `Le revenu imposable${run ? ofYear.fr : ' lui-même'}, ${chf(rateAt)}${NB}: ${rateText(rate, 'fr')}.`,
          `Das steuerbare Einkommen${run ? ofYear.de : ' selbst'}, ${chf(rateAt)}: ${rateText(rate, 'de')}.`,
          `Il reddito imponibile${run ? ofYear.it : ' stesso'}, ${chf(rateAt)}: ${rateText(rate, 'it')}.`,
        ),
  );

  // The base tax on income.
  const trBase = new Trace().from(rateIncome, taxableIncome);
  trBase.p(P.incomeScale);
  const incomeBaseAmount = run
    ? taxAt(scale, exactRate, taxable)
    : baseTax(scale, taxable, input.family);
  const incomeBase = trBase.line(
    incomeBaseAmount,
    t(
      'Base tax on income (impôt de base, coefficient 1.00)',
      'Impôt de base sur le revenu (coefficient 1.00)',
      'Einfache Steuer auf dem Einkommen (impôt de base, Koeffizient 1.00)',
      'Imposta di base sul reddito (impôt de base, coefficiente 1.00)',
    ),
    incomeBaseAmount
      ? t(
          `${chf(taxable)} at ${rateText(rate, 'en')}, to 5 centimes${run ? '' : ', as the canton’s table prints it'}: ${chf(incomeBaseAmount)}.`,
          `${chf(taxable)} à ${rateText(rate, 'fr')}, à 5 centimes près${run ? '' : ', comme la table du canton l’indique'}${NB}: ${chf(incomeBaseAmount)}.`,
          `${chf(taxable)} zu ${rateText(rate, 'de')}, auf 5 Rappen${run ? '' : ', wie es die Tabelle des Kantons angibt'}: ${chf(incomeBaseAmount)}.`,
          `${chf(taxable)} al ${rateText(rate, 'it')}, ai 5 centesimi${run ? '' : ', come indica la tabella del Cantone'}: ${chf(incomeBaseAmount)}.`,
        )
      : t(
          'At this income the scale gives no tax.',
          'À ce revenu, le barème ne donne pas d’impôt.',
          'Bei diesem Einkommen gibt der Tarif keine Steuer.',
          'A questo reddito la tariffa non dà imposta.',
        ),
  );

  const communeSources = [P.communes.source, coefficientRule().source];
  /** A base tax times a coefficient, to 5 centimes. */
  const times = (
    base: Line,
    coefficient: number,
    sources: readonly string[],
    label: Required<Text>,
  ) => {
    const amount = round5(base.amount * coefficient, 10_000);
    return new Trace()
      .from(base)
      .src(...sources)
      .line(
        amount,
        label,
        t(
          `${chf(base.amount)} x ${pc(coefficient, 'en')}, to 5 centimes: ${chf(amount)}.`,
          `${chf(base.amount)} x ${pc(coefficient, 'fr')}, à 5 centimes près${NB}: ${chf(amount)}.`,
          `${chf(base.amount)} x ${pc(coefficient, 'de')}, auf 5 Rappen: ${chf(amount)}.`,
          `${chf(base.amount)} x ${pc(coefficient, 'it')}, a 5 centesimi: ${chf(amount)}.`,
        ),
      );
  };
  const canton = P.coefficient.value;
  const cantonSources = [P.coefficient.source, coefficientRule().source];

  // The cantonal tax on income, less the rebate per child, and the communal tax.
  const cantonalBeforeRebate = times(
    incomeBase,
    canton,
    cantonSources,
    t(
      `Cantonal tax on income before the rebate per child (${pc(canton, 'en')})`,
      `Impôt cantonal sur le revenu avant le rabais par enfant (${pc(canton, 'fr')})`,
      `Kantonssteuer auf dem Einkommen vor dem Rabatt pro Kind (${pc(canton, 'de')})`,
      `Imposta cantonale sul reddito prima dello sconto per figlio (${pc(canton, 'it')})`,
    ),
  );
  const children = input.rebateChildren ?? 0;
  const trRebate = new Trace().from(cantonalBeforeRebate);
  const perChild = children ? trRebate.p(P.amounts.childRebate) : P.amounts.childRebate.value;
  if (children && children % 1) trRebate.src(...(input.familySources ?? []));
  if (children && run) trRebate.src(`${GUIDE} p. 51`).from(rated, taxableIncome);
  // For part of a year, in the proportion of the taxable income to the income of the rate (guide
  // p. 51).
  const [num, den] = run && rated.amount > 0 ? [taxable, rated.amount] : [1, 1];
  const whole = roundTo(perChild * 2 * children * num, 2 * den, 5);
  const rebateAmount = Math.min(whole, cantonalBeforeRebate.amount);
  const rebate = trRebate.line(
    -rebateAmount || 0,
    t(
      'Tax rebate for children (rabais d’impôt)',
      'Rabais d’impôt pour enfants',
      'Steuerrabatt für Kinder (rabais d’impôt)',
      'Sconto d’imposta per figli (rabais d’impôt)',
    ),
    children
      ? t(
          `${chf(perChild)} x ${children}${num === den ? '' : ', in proportion of the income of the period'}${rebateAmount < whole ? ', never more than the cantonal tax' : ''}: ${chf(rebateAmount)}.`,
          `${chf(perChild)} x ${decimals(String(children), 'fr')}${num === den ? '' : ', en proportion du revenu de la période'}${rebateAmount < whole ? ', jamais plus que l’impôt cantonal' : ''}${NB}: ${chf(rebateAmount)}.`,
          `${chf(perChild)} x ${children}${num === den ? '' : ', im Verhältnis zum Einkommen der Periode'}${rebateAmount < whole ? ', nie mehr als die Kantonssteuer' : ''}: ${chf(rebateAmount)}.`,
          `${chf(perChild)} x ${children}${num === den ? '' : ', in proporzione al reddito del periodo'}${rebateAmount < whole ? ', mai più dell’imposta cantonale' : ''}: ${chf(rebateAmount)}.`,
        )
      : t('No child.', 'Pas d’enfant.', 'Kein Kind.', 'Nessun figlio.'),
  );
  const cantonalIncomeAmount = cantonalBeforeRebate.amount - rebateAmount;
  const cantonalIncome = children
    ? new Trace()
        .from(cantonalBeforeRebate, rebate)
        .src(...cantonSources, P.amounts.childRebate.source)
        .line(
          cantonalIncomeAmount,
          t(
            'Cantonal tax on income (impôt cantonal)',
            'Impôt cantonal sur le revenu',
            'Kantonssteuer auf dem Einkommen (impôt cantonal)',
            'Imposta cantonale sul reddito (impôt cantonal)',
          ),
          t(
            `${chf(cantonalBeforeRebate.amount)} less the rebate for children ${chf(rebateAmount)}: ${chf(cantonalIncomeAmount)}.`,
            `${chf(cantonalBeforeRebate.amount)} moins le rabais pour enfants ${chf(rebateAmount)}${NB}: ${chf(cantonalIncomeAmount)}.`,
            `${chf(cantonalBeforeRebate.amount)} minus der Rabatt für Kinder ${chf(rebateAmount)}: ${chf(cantonalIncomeAmount)}.`,
            `${chf(cantonalBeforeRebate.amount)} meno lo sconto per figli ${chf(rebateAmount)}: ${chf(cantonalIncomeAmount)}.`,
          ),
        )
    : {
        ...cantonalBeforeRebate,
        label: t(
          `Cantonal tax on income (impôt cantonal, ${pc(canton, 'en')})`,
          `Impôt cantonal sur le revenu (${pc(canton, 'fr')})`,
          `Kantonssteuer auf dem Einkommen (impôt cantonal, ${pc(canton, 'de')})`,
          `Imposta cantonale sul reddito (impôt cantonal, ${pc(canton, 'it')})`,
        ),
      };
  const communalIncome = times(
    incomeBase,
    C.rate,
    communeSources,
    t(
      `Communal tax on income, ${C.name} (impôt communal, ${pc(C.rate, 'en')})`,
      `Impôt communal sur le revenu, ${C.name} (${pc(C.rate, 'fr')})`,
      `Gemeindesteuer auf dem Einkommen, ${C.name} (impôt communal, ${pc(C.rate, 'de')})`,
      `Imposta comunale sul reddito, ${C.name} (impôt communal, ${pc(C.rate, 'it')})`,
    ),
  );

  // Wealth tax.
  const trWb = new Trace().from(taxableWealth).src(...(input.familySources ?? []));
  const wealthScale = trWb.p(P.wealthScale);
  if (input.family) trWb.p(familyRate());
  const wealthYear = baseTax(wealthScale, taxableWealth.amount, input.family);
  const wealthBaseAmount = run ? forDaysTax(wealthYear, 1, run.py, 5, 'near') : wealthYear;
  if (run) trWb.src(NE_PART_YEAR.sources.wealth);
  const days = run ? daysText(run.py) : NONE;
  const at = input.family
    ? t(
        `, at the rate of ${pc(share, 'en')} of it`,
        `, au taux de ${pc(share, 'fr')} de celle-ci`,
        `, zum Satz von ${pc(share, 'de')} davon`,
        `, all’aliquota del ${pc(share, 'it')} di essa`,
      )
    : NONE;
  const wealthBase = trWb.line(
    wealthBaseAmount,
    t(
      'Base tax on wealth (impôt de base, coefficient 1.00)',
      'Impôt de base sur la fortune (coefficient 1.00)',
      'Einfache Steuer auf dem Vermögen (impôt de base, Koeffizient 1.00)',
      'Imposta di base sulla sostanza (impôt de base, coefficiente 1.00)',
    ),
    t(
      `The wealth scale at ${chf(taxableWealth.amount)}${at.en}${days.en}: ${chf(wealthBaseAmount)}.`,
      `Le barème de la fortune à ${chf(taxableWealth.amount)}${at.fr}${days.fr}${NB}: ${chf(wealthBaseAmount)}.`,
      `Der Vermögenstarif bei ${chf(taxableWealth.amount)}${at.de}${days.de}: ${chf(wealthBaseAmount)}.`,
      `La tariffa della sostanza a ${chf(taxableWealth.amount)}${at.it}${days.it}: ${chf(wealthBaseAmount)}.`,
    ),
  );
  const cantonalWealth = times(
    wealthBase,
    canton,
    cantonSources,
    t(
      `Cantonal tax on wealth (impôt cantonal, ${pc(canton, 'en')})`,
      `Impôt cantonal sur la fortune (${pc(canton, 'fr')})`,
      `Kantonssteuer auf dem Vermögen (impôt cantonal, ${pc(canton, 'de')})`,
      `Imposta cantonale sulla sostanza (impôt cantonal, ${pc(canton, 'it')})`,
    ),
  );
  const communalWealth = times(
    wealthBase,
    C.rate,
    communeSources,
    t(
      `Communal tax on wealth, ${C.name} (impôt communal, ${pc(C.rate, 'en')})`,
      `Impôt communal sur la fortune, ${C.name} (${pc(C.rate, 'fr')})`,
      `Gemeindesteuer auf dem Vermögen, ${C.name} (impôt communal, ${pc(C.rate, 'de')})`,
      `Imposta comunale sulla sostanza, ${C.name} (impôt communal, ${pc(C.rate, 'it')})`,
    ),
  );

  const parts = [cantonalIncome, communalIncome, cantonalWealth, communalWealth];
  const totalAmount = sum(parts);
  const [ci, mi, cw, mw] = parts.map((l) => chf(l.amount));
  const total = new Trace()
    .from(...parts)
    .src(coefficientRule().source)
    .line(
      totalAmount,
      t(
        'Cantonal and communal tax (impôt direct cantonal et communal)',
        'Impôt direct cantonal et communal',
        'Kantons- und Gemeindesteuer (impôt direct cantonal et communal)',
        'Imposta cantonale e comunale (impôt direct cantonal et communal)',
      ),
      t(
        `Income: cantonal ${ci} + communal ${mi}; wealth: cantonal ${cw} + communal ${mw}; total ${chf(totalAmount)}.`,
        `Revenu${NB}: cantonal ${ci} + communal ${mi}${NB}; fortune${NB}: cantonal ${cw} + communal ${mw}${NB}; total ${chf(totalAmount)}.`,
        `Einkommen: Kanton ${ci} + Gemeinde ${mi}; Vermögen: Kanton ${cw} + Gemeinde ${mw}; Total ${chf(totalAmount)}.`,
        `Reddito: cantonale ${ci} + comunale ${mi}; sostanza: cantonale ${cw} + comunale ${mw}; totale ${chf(totalAmount)}.`,
      ),
    );

  return {
    ...form,
    family: input.family,
    rateIncome,
    rate,
    taxes: {
      incomeBase,
      cantonalBeforeRebate,
      rebate,
      cantonalIncome,
      communalIncome,
      wealthBase,
      cantonalWealth,
      communalWealth,
      total,
    },
  };
}

/** For the sources test: the cited rules this module applies. */
export const ASSESS_RULES = (): Cited<unknown>[] => [
  amountSteps(),
  familyRate(),
  coefficientRule(),
];

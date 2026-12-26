// From the lines of the return to the taxes: the second half of the engine, and the part the
// canton's tariffs and the federal calculator check on their own (test/tariffs.test.ts,
// test/estv-rates.test.ts).
//
// Income, in the order of the return (ju-2025-form-di p. 2 and 3): the income lines (490) less the
// deductions 500 to 555 are the net income I (560); less the medical costs and donations (580, 585),
// the net income II (590); less the personal deductions (600 to 680), in whole CHF 100, the taxable
// income (690). Wealth: the assets (790) less the debts are the net wealth (840); less the
// deductions 860 and 870, in whole CHF 1,000, the taxable wealth (890).
//
// Taxes (LI art. 2, 35, 48, 106): the scales give a unit tax, which the State levies times its
// quotité and the commune times its own; the church tax is a percentage of the State's tax.
import {
  chf,
  daysText,
  forDaysTax,
  round5,
  text as t,
  Trace,
  type Cited,
  type PartYearRun,
} from '@taxpresso/rules-ch';
import { communeByRef, type JuCommune } from './communes.js';
import { amountSteps, churchTax, communalTax, familyScale } from './law.js';
import { juParamsFor, type JuTaxYear } from './params.js';
import {
  ASSETS,
  COSTS,
  DEBTS,
  DEDUCTIONS,
  INCOME,
  PERSONAL,
  rubric,
  WEALTH_DEDUCTIONS,
  wealthRubric,
} from './rubrics.js';
import { incomeTax, wealthTax } from './tariff.js';
import type {
  CommuneRef,
  Item,
  ItemAmount,
  JuIccResult,
  JuReturnLines,
  JuTaxResult,
  Line,
  Text,
} from './types.js';
import { JU_PART_YEAR } from './part-year.js';

export class JuInputError extends Error {}

const NB = '\u00a0';
const FORM = 'ju-2025-form-di';
const LAW = 'ju-2026-law-li';

/** A quotité in hundredths, as the canton prints it: 285 -> "2.85", "2,85" in French. */
export const quotite = (hundredths: number, lang: keyof Text) => {
  const s = (hundredths / 100).toFixed(2);
  return lang === 'fr' ? s.replace('.', ',') : s;
};

/** Hundredths of a percent: 810 -> "8.1 %". */
const pc = (hundredths: number, lang: keyof Text) => {
  const s = String(hundredths / 100);
  return `${lang === 'fr' || lang === 'it' ? s.replace('.', ',') : s}${NB}%`;
};

/** The church tax of the household: which church, its rate, and where the rate comes from. */
export interface ChurchRate {
  church: 'catholic' | 'reformed';
  /** In hundredths of a percent of the State's tax. */
  rate: number;
}

export interface JuAssessInput {
  taxYear: JuTaxYear;
  /** The commune of residence on 31 December, by its BFS number or name. */
  commune: string | number;
  /** A married couple, or a parent keeping house alone with their children. */
  family: boolean;
  /** Documents that say how the household was found to be a family (children, custody). */
  familySources?: readonly string[];
  /** The church tax, when asked for. */
  church?: ChurchRate | null;
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<JuTaxResult>;
}

/** An amount as printed, as an item with its line's label. */
function asItem(item: Item | ItemAmount, wealth: boolean): Item {
  if ('label' in item) return item;
  const r = wealth ? wealthRubric(item.code) : rubric(item.code);
  if (!r) throw new JuInputError(`Unknown ${wealth ? 'wealth ' : ''}line code ${item.code}.`);
  return {
    code: item.code,
    person: item.person,
    amount: item.amount,
    label: r.label,
    how: t('As given.', 'Tel que donné.', 'Wie angegeben.', 'Come indicato.'),
    sources: [r.source],
  };
}

const sum = (items: readonly { amount: number }[]) => items.reduce((s, i) => s + i.amount, 0);
const of = <T extends { code: string }>(items: readonly T[], codes: Set<string>) =>
  items.filter((i) => codes.has(i.code));

/** The subtotals of the form, from the items so far (the later sections may still be empty). */
export function subtotals(items: readonly { code: string; amount: number }[]) {
  const gross = sum(of(items, INCOME));
  const net = gross + sum(of(items, DEDUCTIONS));
  const afterCosts = net + sum(of(items, COSTS));
  const beforeRounding = afterCosts + sum(of(items, PERSONAL));
  return { gross, net, afterCosts, beforeRounding };
}

function only(items: readonly Item[], groups: readonly Set<string>[], what: string) {
  const unknown = items.filter((i) => !groups.some((g) => g.has(i.code)));
  if (unknown.length) {
    throw new JuInputError(`Not ${what}: ${unknown.map((i) => i.code).join(', ')}.`);
  }
}

/** The commune of a year, or an input error. */
export function communeOf(taxYear: JuTaxYear, ref: string | number): JuCommune {
  const c = communeByRef(taxYear, ref);
  if (!c) throw new JuInputError(`Unknown Jura commune for ${taxYear}: ${ref}.`);
  return c;
}

/** The commune reference of a result: its number, its name and the quotité applied. */
export function communeRef(taxYear: JuTaxYear, ref: string | number): CommuneRef {
  const c = communeOf(taxYear, ref);
  return { bfs: c.bfs, name: c.name, rate: c.rate };
}

/** The lines of the return and its totals down to the taxable income and wealth (690, 890). */
export function formLines(
  input: Pick<JuAssessInput, 'incomeItems' | 'wealthItems'>,
): JuReturnLines {
  const items = input.incomeItems.map((i) => asItem(i, false));
  const wealthItems = input.wealthItems.map((i) => asItem(i, true));
  only(items, [INCOME, DEDUCTIONS, COSTS, PERSONAL], 'an income line');
  only(wealthItems, [ASSETS, DEBTS, WEALTH_DEDUCTIONS], 'a wealth line');
  const steps = amountSteps();
  const s = subtotals(items);
  const lines = of(items, INCOME);
  const grossIncome = new Trace()
    .src(`${LAW} art. 50 al. 1 (p. 32); ${FORM} p. 2 (code 490)`)
    .from(...lines)
    .line(
      s.gross,
      t(
        'Total income (revenu total, 490)',
        'Revenu total (490)',
        'Total der Einkünfte (revenu total, 490)',
        'Totale dei redditi (revenu total, 490)',
      ),
      t(
        `The income lines added up: ${chf(s.gross)}.`,
        `Lignes de revenu additionnées${NB}: ${chf(s.gross)}.`,
        `Die Einkommenszeilen zusammengezählt: ${chf(s.gross)}.`,
        `Somma delle righe di reddito: ${chf(s.gross)}.`,
      ),
    );
  const deductions = of(items, DEDUCTIONS);
  const off = chf(-sum(deductions));
  const netIncome = new Trace()
    .src(`${FORM} p. 3 (code 560)`)
    .from(grossIncome, ...deductions)
    .line(
      s.net,
      t(
        'Net income I (revenu net I, 560)',
        'Revenu net I (560)',
        'Nettoeinkommen I (revenu net I, 560)',
        'Reddito netto I (revenu net I, 560)',
      ),
      t(
        `Total income less the deductions 500 to 555 (${off}): ${chf(s.net)}.`,
        `Revenu total moins les déductions 500 à 555 (${off})${NB}: ${chf(s.net)}.`,
        `Total der Einkünfte minus die Abzüge 500 bis 555 (${off}): ${chf(s.net)}.`,
        `Totale dei redditi meno le deduzioni da 500 a 555 (${off}): ${chf(s.net)}.`,
      ),
    );
  const costs = of(items, COSTS);
  const less = chf(-sum(costs));
  const incomeAfterCosts = new Trace()
    .src(`${FORM} p. 3 (code 590)`)
    .from(netIncome, ...costs)
    .line(
      s.afterCosts,
      t(
        'Net income II (revenu net II, 590)',
        'Revenu net II (590)',
        'Nettoeinkommen II (revenu net II, 590)',
        'Reddito netto II (revenu net II, 590)',
      ),
      t(
        `${chf(s.net)} less the medical costs and donations (${less}): ${chf(s.afterCosts)}.`,
        `${chf(s.net)} moins les frais de maladie et les dons (${less})${NB}: ${chf(s.afterCosts)}.`,
        `${chf(s.net)} minus Krankheitskosten und Spenden (${less}): ${chf(s.afterCosts)}.`,
        `${chf(s.net)} meno le spese di malattia e le donazioni (${less}): ${chf(s.afterCosts)}.`,
      ),
    );
  const personal = of(items, PERSONAL);
  const own = chf(-sum(personal));
  const trTaxable = new Trace().src(`${FORM} p. 3 (code 690)`).from(incomeAfterCosts, ...personal);
  const unit = trTaxable.p(steps);
  const floorTo = (v: number, step: number) => Math.floor(Math.max(0, v) / step) * step;
  const taxable = floorTo(s.beforeRounding, unit.income);
  const taxableIncome = trTaxable.line(
    taxable,
    t(
      'Taxable income (revenu imposable, 690)',
      'Revenu imposable (690)',
      'Steuerbares Einkommen (revenu imposable, 690)',
      'Reddito imponibile (revenu imposable, 690)',
    ),
    t(
      `${chf(s.afterCosts)} less the personal deductions (${own}); in whole CHF 100, never below zero: ${chf(taxable)}.`,
      `${chf(s.afterCosts)} moins les déductions personnelles (${own})${NB}; par CHF 100 entiers, jamais négatif${NB}: ${chf(taxable)}.`,
      `${chf(s.afterCosts)} minus die persönlichen Abzüge (${own}); in ganzen CHF 100, nie unter null: ${chf(taxable)}.`,
      `${chf(s.afterCosts)} meno le deduzioni personali (${own}); in CHF 100 interi, mai sotto zero: ${chf(taxable)}.`,
    ),
  );

  const assets = of(wealthItems, ASSETS);
  const debts = of(wealthItems, DEBTS);
  const free = of(wealthItems, WEALTH_DEDUCTIONS);
  const grossAmount = sum(assets);
  const grossWealth = new Trace()
    .src(`${FORM} p. 4 (code 790)`)
    .from(...assets)
    .line(
      grossAmount,
      t(
        'Total wealth (total de l’actif, 790)',
        'Total de l’actif (790)',
        'Total Vermögen (total de l’actif, 790)',
        'Totale della sostanza (total de l’actif, 790)',
      ),
      t(
        `The assets added up: ${chf(grossAmount)}.`,
        `Eléments de fortune additionnés${NB}: ${chf(grossAmount)}.`,
        `Die Vermögenswerte zusammengezählt: ${chf(grossAmount)}.`,
        `Somma degli elementi della sostanza: ${chf(grossAmount)}.`,
      ),
    );
  const netAmount = grossAmount + sum(debts);
  const owed = chf(-sum(debts));
  const netWealth = new Trace()
    .src(`${FORM} p. 4 (code 840)`)
    .from(grossWealth, ...debts)
    .line(
      netAmount,
      t(
        'Net wealth (fortune nette, 840)',
        'Fortune nette (840)',
        'Reinvermögen (fortune nette, 840)',
        'Sostanza netta (fortune nette, 840)',
      ),
      t(
        `Total wealth less the debts (${owed}): ${chf(netAmount)}.`,
        `Total de l’actif moins les dettes (${owed})${NB}: ${chf(netAmount)}.`,
        `Total Vermögen minus die Schulden (${owed}): ${chf(netAmount)}.`,
        `Totale della sostanza meno i debiti (${owed}): ${chf(netAmount)}.`,
      ),
    );
  const trWealth = new Trace().src(`${FORM} p. 4 (code 890)`).from(netWealth, ...free);
  const wealthAmount = floorTo(netAmount + sum(free), trWealth.p(steps).wealth);
  const freed = chf(-sum(free));
  const taxableWealth = trWealth.line(
    wealthAmount,
    t(
      'Taxable wealth (fortune imposable, 890)',
      'Fortune imposable (890)',
      'Steuerbares Vermögen (fortune imposable, 890)',
      'Sostanza imponibile (fortune imposable, 890)',
    ),
    t(
      `${chf(netAmount)} less the deductions 860 and 870 (${freed}); in whole CHF 1,000, never below zero: ${chf(wealthAmount)}.`,
      `${chf(netAmount)} moins les déductions 860 et 870 (${freed})${NB}; par CHF 1’000 entiers, jamais négatif${NB}: ${chf(wealthAmount)}.`,
      `${chf(netAmount)} minus die Abzüge 860 und 870 (${freed}); in ganzen CHF 1’000, nie unter null: ${chf(wealthAmount)}.`,
      `${chf(netAmount)} meno le deduzioni 860 e 870 (${freed}); in CHF 1’000 interi, mai sotto zero: ${chf(wealthAmount)}.`,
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

export function assess(input: JuAssessInput): JuIccResult {
  const P = juParamsFor(input.taxYear);
  const C = communeOf(input.taxYear, input.commune);
  const form = formLines(input);
  const { taxableIncome } = form;
  const { taxableWealth } = form.wealth;
  const { run } = input;
  const scale = input.family ? P.incomeScale.family : P.incomeScale.single;

  // For part of a year, the rate of the full year's income (LI art. 55 al. 3).
  const rated = run ? run.year.icc!.taxableIncome : taxableIncome;
  const trRate = new Trace().from(rated).src(scale.source, ...(input.familySources ?? []));
  if (run) trRate.src(JU_PART_YEAR.sources.income);
  if (input.family) trRate.src(familyScale().source);
  const rateIncome = trRate.line(
    rated.amount,
    t(
      'Income that sets the rate',
      'Revenu déterminant le taux',
      'Satzbestimmendes Einkommen',
      'Reddito determinante per l’aliquota',
    ),
    input.family
      ? t(
          `${chf(rated.amount)}, on the scale for married couples and for parents alone with their children.`,
          `${chf(rated.amount)}, au tarif des couples mariés et des parents seuls avec leurs enfants.`,
          `${chf(rated.amount)}, nach dem Tarif für Ehepaare und für Eltern allein mit ihren Kindern.`,
          `${chf(rated.amount)}, secondo la tariffa per i coniugi e per i genitori soli con i loro figli.`,
        )
      : t(
          `${chf(rated.amount)}, on the scale for people taxed alone.`,
          `${chf(rated.amount)}, au tarif des personnes seules.`,
          `${chf(rated.amount)}, nach dem Tarif für Alleinstehende.`,
          `${chf(rated.amount)}, secondo la tariffa per le persone sole.`,
        ),
  );

  /** The tax on the income at a quotité: a part year's income at the rate of the full year's. */
  const onIncome = (rate: number) => {
    const year = incomeTax(scale.value, rated.amount, rate);
    if (!run) return year;
    return rated.amount > 0 ? round5(year * taxableIncome.amount, rated.amount) : 0;
  };
  const onWealth = (rate: number) => {
    const year = wealthTax(P.wealthScale.value, taxableWealth.amount, rate);
    return run ? forDaysTax(year, 1, run.py, 5, 'near') : year;
  };
  const days = run ? daysText(run.py) : t('', '', '', '');

  type Who = { name: Text; term: string; rate: number; sources: string[] };
  const state: Who = {
    name: t('Cantonal tax', 'Impôt d’Etat', 'Kantonssteuer', 'Imposta cantonale'),
    term: 'impôt d’Etat',
    rate: P.stateRate.value,
    sources: [P.stateRate.source],
  };
  const commune: Who = {
    name: t(
      `Communal tax, ${C.name}`,
      `Impôt communal, ${C.name}`,
      `Gemeindesteuer, ${C.name}`,
      `Imposta comunale, ${C.name}`,
    ),
    term: 'impôt communal',
    rate: C.rate,
    sources: [P.communes.source, communalTax().source],
  };
  const taxLine = (who: Who, what: 'income' | 'wealth'): Line => {
    const income = what === 'income';
    const base = income ? taxableIncome : taxableWealth;
    const amount = income ? onIncome(who.rate) : onWealth(who.rate);
    const on = income
      ? t('income', 'le revenu', 'Einkommen', 'reddito')
      : t('wealth', 'la fortune', 'Vermögen', 'sostanza');
    const tr = new Trace()
      .from(base, ...(income ? [rateIncome] : []))
      .src(income ? scale.source : P.wealthScale.source, ...who.sources);
    if (run && !income) tr.src(JU_PART_YEAR.sources.wealth);
    const from = P.wealthScale.value.from * 100;
    if (!income && amount === 0 && base.amount < from) {
      return tr.line(
        0,
        named(who, on),
        t(
          `Taxable wealth under ${chf(from)}: no wealth tax.`,
          `Fortune imposable inférieure à ${chf(from)}${NB}: pas d’impôt sur la fortune.`,
          `Steuerbares Vermögen unter ${chf(from)}: keine Vermögenssteuer.`,
          `Sostanza imponibile inferiore a ${chf(from)}: nessuna imposta sulla sostanza.`,
        ),
      );
    }
    const year = run && income;
    return tr.line(
      amount,
      named(who, on),
      t(
        `The scale on ${chf(base.amount)}${year ? `, at the rate of ${chf(rated.amount)} for the year` : ''}${income ? '' : days.en}, times the rate (quotité) ${quotite(who.rate, 'en')}: ${chf(amount)}.`,
        `Le barème sur ${chf(base.amount)}${year ? `, au taux de ${chf(rated.amount)} pour l’année` : ''}${income ? '' : days.fr}, fois la quotité ${quotite(who.rate, 'fr')}${NB}: ${chf(amount)}.`,
        `Der Tarif auf ${chf(base.amount)}${year ? `, zum Satz von ${chf(rated.amount)} fürs Jahr` : ''}${income ? '' : days.de}, mal den Steuerfuss (quotité) ${quotite(who.rate, 'de')}: ${chf(amount)}.`,
        `La tariffa su ${chf(base.amount)}${year ? `, all’aliquota di ${chf(rated.amount)} per l’anno` : ''}${income ? '' : days.it}, per il moltiplicatore (quotité) ${quotite(who.rate, 'it')}: ${chf(amount)}.`,
      ),
    );
  };
  const named = (who: Who, on: Text): Text =>
    t(
      `${who.name.en}, ${on.en} (${who.term})`,
      `${who.name.fr}, sur ${on.fr}`,
      `${who.name.de}, ${on.de} (${who.term})`,
      `${who.name.it}, ${on.it} (${who.term})`,
    );
  const cantonalIncome = taxLine(state, 'income');
  const communalIncome = taxLine(commune, 'income');
  const cantonalWealth = taxLine(state, 'wealth');
  const communalWealth = taxLine(commune, 'wealth');

  let church: Line | null = null;
  if (input.church) {
    const base = cantonalIncome.amount + cantonalWealth.amount;
    const { rate } = input.church;
    const amount = round5(base * rate, 10_000);
    const who =
      input.church.church === 'catholic'
        ? t('Catholic', 'catholique romaine', 'römisch-katholisch', 'cattolica romana')
        : t('Reformed', 'réformée évangélique', 'evangelisch-reformiert', 'evangelica riformata');
    church = new Trace()
      .from(cantonalIncome, cantonalWealth)
      .src(P.communes.source, churchTax().source)
      .line(
        amount,
        t(
          `Church tax, ${who.en} (impôt ecclésiastique)`,
          `Impôt ecclésiastique, Eglise ${who.fr}`,
          `Kirchensteuer, ${who.de} (impôt ecclésiastique)`,
          `Imposta di culto, Chiesa ${who.it} (impôt ecclésiastique)`,
        ),
        t(
          `${pc(rate, 'en')} of the cantonal tax ${chf(base)}: ${chf(amount)}.`,
          `${pc(rate, 'fr')} de l’impôt d’Etat ${chf(base)}${NB}: ${chf(amount)}.`,
          `${pc(rate, 'de')} der Kantonssteuer ${chf(base)}: ${chf(amount)}.`,
          `${pc(rate, 'it')} dell’imposta cantonale ${chf(base)}: ${chf(amount)}.`,
        ),
      );
  }

  const parts = [cantonalIncome, communalIncome, cantonalWealth, communalWealth];
  const totalAmount = sum(parts) + (church?.amount ?? 0);
  const plus = church ? ` + ${chf(church.amount)}` : '';
  const added = `${parts.map((l) => chf(l.amount)).join(' + ')}${plus}`;
  const total = new Trace()
    .from(...parts, church ?? undefined)
    .src(communalTax().source)
    .line(
      totalAmount,
      church
        ? t(
            'Cantonal, communal and church tax (impôts d’Etat, communal et ecclésiastique)',
            'Impôts d’Etat, communal et ecclésiastique',
            'Kantons-, Gemeinde- und Kirchensteuer (impôts d’Etat, communal et ecclésiastique)',
            'Imposte cantonale, comunale e di culto (impôts d’Etat, communal et ecclésiastique)',
          )
        : t(
            'Cantonal and communal tax (impôts d’Etat et communal)',
            'Impôts d’Etat et communal',
            'Kantons- und Gemeindesteuer (impôts d’Etat et communal)',
            'Imposte cantonale e comunale (impôts d’Etat et communal)',
          ),
      t(
        `Income: canton and commune, wealth: canton and commune${church ? ', church' : ''}: ${added} = ${chf(totalAmount)}.`,
        `Revenu${NB}: Etat et commune, fortune${NB}: Etat et commune${church ? ', Eglise' : ''}${NB}: ${added} = ${chf(totalAmount)}.`,
        `Einkommen: Kanton und Gemeinde, Vermögen: Kanton und Gemeinde${church ? ', Kirche' : ''}: ${added} = ${chf(totalAmount)}.`,
        `Reddito: Cantone e Comune, sostanza: Cantone e Comune${church ? ', Chiesa' : ''}: ${added} = ${chf(totalAmount)}.`,
      ),
    );

  return {
    ...form,
    family: input.family,
    rateIncome,
    taxes: { cantonalIncome, communalIncome, cantonalWealth, communalWealth, church, total },
  };
}

/** For the sources test: the cited rules this module applies. */
export const ASSESS_RULES = (): Cited<unknown>[] => [
  amountSteps(),
  familyScale(),
  communalTax(),
  churchTax(),
];

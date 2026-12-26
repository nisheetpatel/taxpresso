// From the lines of the return to the taxes: the second half of the engine, and the part the
// official specimen checks on its own (be-2025-steuererklaerung-formulare-de p. 9, TaxMe's summary
// of the cantonal and communal tax, whose lines are given as printed).
//
// Income, in TaxMe's order: Total Einkünfte; less the Aufwendungen und allgemeine Abzüge (StG
// Art. 31 to 38) is the Reineinkommen, the base of the donations and medical costs (Art. 38a);
// less those and the Sozialabzüge (Art. 40) is the steuerbares Einkommen. Wealth: Total Vermögen
// less the debts (Art. 62) and the Sozialabzüge (Art. 64) is the steuerbares Vermögen.
//
// Taxes (StG Art. 2, Art. 42, Art. 65, Art. 66): the tariffs give the einfache Steuer on income
// (in whole CHF 100) and on wealth (in whole CHF 1,000, nothing under CHF 100,000); the canton, the
// commune and the church each levy a multiple of the same einfache Steuer (their Steueranlagen and
// church tax rate); the wealth tax of all three is cut to the maximum burden when it is higher.
import {
  chf,
  daysText,
  forDaysTax,
  PART_YEAR_MAXIMUM,
  roundCentime,
  Trace,
  yearRateLine,
  type Cited,
  type PartYear,
  type PartYearRun,
  text as t,
} from '@taxpresso/rules-ch';
import { churchRate, type BeCommune, type Confession } from './communes.js';
import { NOTE } from './explain.js';
import { churchRates, maxBurden, multipliers, tariffSteps, wealthFreeBelow } from './law.js';
import { beParamsFor, type BeTaxYear } from './params.js';
import { ASSETS, DEBTS, DEDUCTIONS, INCOME, PERSONAL, rubric, WEALTH_SOCIAL } from './rubrics.js';
import { stepsTotal, tariffFraction, type StepTariff } from './tariff.js';
import { BE_PART_YEAR, BE_RATE } from './part-year.js';
import type {
  BeIccResult,
  BeTaxResult,
  CommuneRef,
  Item,
  ItemAmount,
  Line,
  Text,
} from './types.js';

export class BeInputError extends Error {}

/** A fact the household has not given and the tax depends on: the result says what to answer. */
export class BeUnsupported extends Error {
  constructor(readonly note: Text) {
    super(note.en);
  }
}

const NB = ' ';
const SUMMARY = 'be-2025-steuererklaerung-formulare-de p. 9';

export interface BeAssessInput {
  taxYear: BeTaxYear;
  /** BFS number of the commune of residence on 31 December. */
  commune: number;
  tariff: 'married' | 'other';
  /** The documents that say which tariff applies, when the household needs them. */
  tariffSources?: readonly string[];
  /**
   * The church tax, when asked for: the household's confession (one; spouses of different
   * confessions are not supported) and the part of the commune where the parishes differ. `none`:
   * the household said it pays no church tax. Undefined: not asked.
   */
  church?: { confession: Confession; part?: string };
  /**
   * Income from wealth for the maximum burden (Art. 66 Abs. 2 and 3): income from securities and
   * accounts less the costs of keeping them and the debt interest. Default zero.
   */
  wealthYield?: Line;
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<BeTaxResult>;
}

/** An amount as printed, as an item with its line's label. */
export function asItem(item: Item | ItemAmount): Item {
  if ('label' in item) return item;
  const r = rubric(item.code);
  if (!r) throw new BeInputError(`Unknown line code ${item.code} on the Bern return.`);
  return {
    code: item.code,
    person: item.person,
    amount: item.amount,
    label: r.label,
    how: t('As given.', 'Tel que donné.', 'Wie angegeben.', 'Come indicato.'),
    sources: [r.source],
  };
}

const sum = (items: readonly Item[]) => items.reduce((s, i) => s + i.amount, 0);

function only(items: readonly Item[], groups: readonly Set<string>[], what: string) {
  const unknown = items.filter((i) => !groups.some((g) => g.has(i.code)));
  if (unknown.length) {
    throw new BeInputError(`Not ${what}: ${unknown.map((i) => i.code).join(', ')}.`);
  }
}

export interface IncomeTotals {
  grossIncome: Line;
  totalDeductions: Line;
  netIncome: Line;
  personalDeductions: Line;
  taxableIncome: Line;
}

/** The totals of TaxMe's summary, in its order, from the items. */
export function incomeTotals(items: readonly Item[]): IncomeTotals {
  only(items, [INCOME, DEDUCTIONS, PERSONAL], 'an income line');
  const income = items.filter((i) => INCOME.has(i.code));
  const deductions = items.filter((i) => DEDUCTIONS.has(i.code));
  const personal = items.filter((i) => PERSONAL.has(i.code));
  const gross = sum(income);
  const ded = sum(deductions);
  const net = gross + ded;
  const pers = sum(personal);
  const taxable = Math.max(0, net + pers);
  const grossIncome = new Trace()
    .src(SUMMARY)
    .from(...income)
    .line(
      gross,
      t(
        'Total income (Total Einkünfte)',
        'Total des revenus (Total Einkünfte)',
        'Total Einkünfte',
        'Totale dei redditi (Total Einkünfte)',
      ),
      t(
        `The ${income.length} income lines added up: ${chf(gross)}.`,
        `Les ${income.length} lignes de revenu additionnées${NB}: ${chf(gross)}.`,
        `Die ${income.length} Einkommenszeilen zusammengezählt: ${chf(gross)}.`,
        `Le ${income.length} righe di reddito sommate: ${chf(gross)}.`,
      ),
    );
  const totalDeductions = new Trace()
    .src(SUMMARY)
    .from(...deductions)
    .line(
      ded,
      t(
        'Total expenses and general deductions (Total Aufwendungen und allgemeine Abzüge)',
        'Total des frais et déductions générales (Total Aufwendungen und allgemeine Abzüge)',
        'Total Aufwendungen und allgemeine Abzüge',
        'Totale delle spese e deduzioni generali (Total Aufwendungen und allgemeine Abzüge)',
      ),
      t(
        `The ${deductions.length} deductions added up: ${chf(-ded)}.`,
        `Les ${deductions.length} déductions additionnées${NB}: ${chf(-ded)}.`,
        `Die ${deductions.length} Abzüge zusammengezählt: ${chf(-ded)}.`,
        `Le ${deductions.length} deduzioni sommate: ${chf(-ded)}.`,
      ),
    );
  const netIncome = new Trace()
    .src(SUMMARY)
    .from(grossIncome, totalDeductions)
    .line(
      net,
      t(
        'Net income (Reineinkommen)',
        'Revenu net (Reineinkommen)',
        'Reineinkommen',
        'Reddito netto (Reineinkommen)',
      ),
      t(
        `Total income less the expenses and general deductions: ${chf(net)}.`,
        `Total des revenus moins les frais et déductions générales${NB}: ${chf(net)}.`,
        `Total der Einkünfte minus Aufwendungen und allgemeine Abzüge: ${chf(net)}.`,
        `Totale dei redditi meno le spese e le deduzioni generali: ${chf(net)}.`,
      ),
    );
  const personalDeductions = new Trace()
    .src(SUMMARY)
    .from(...personal)
    .line(
      pers,
      t(
        'Total personal and social deductions (Total persönliche Abzüge / Sozialabzüge)',
        'Total des déductions personnelles et sociales (Total persönliche Abzüge / Sozialabzüge)',
        'Total persönliche Abzüge / Sozialabzüge',
        'Totale delle deduzioni personali e sociali (Total persönliche Abzüge / Sozialabzüge)',
      ),
      t(
        `The ${personal.length} deductions added up: ${chf(-pers)}.`,
        `Les ${personal.length} déductions additionnées${NB}: ${chf(-pers)}.`,
        `Die ${personal.length} Abzüge zusammengezählt: ${chf(-pers)}.`,
        `Le ${personal.length} deduzioni sommate: ${chf(-pers)}.`,
      ),
    );
  const taxableIncome = new Trace()
    .src(SUMMARY)
    .from(netIncome, personalDeductions)
    .line(
      taxable,
      t(
        'Taxable income (steuerbares Einkommen)',
        'Revenu imposable (steuerbares Einkommen)',
        'Steuerbares Einkommen',
        'Reddito imponibile (steuerbares Einkommen)',
      ),
      t(
        `Net income less the personal and social deductions, never below zero: ${chf(taxable)}.`,
        `Revenu net moins les déductions personnelles et sociales, jamais négatif${NB}: ${chf(taxable)}.`,
        `Nettoeinkommen minus persönliche Abzüge und Sozialabzüge, nie unter null: ${chf(taxable)}.`,
        `Reddito netto meno le deduzioni personali e sociali, mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  return { grossIncome, totalDeductions, netIncome, personalDeductions, taxableIncome };
}

/** The wealth totals: Total Vermögen, then less the debts and the Sozialabzüge, never below zero. */
export function wealthTotals(items: readonly Item[]): { grossWealth: Line; taxableWealth: Line } {
  only(items, [ASSETS, DEBTS, WEALTH_SOCIAL], 'a wealth line');
  const assets = items.filter((i) => ASSETS.has(i.code));
  const less = items.filter((i) => !ASSETS.has(i.code));
  const gross = sum(assets);
  const taxable = Math.max(0, gross + sum(less));
  const grossWealth = new Trace()
    .src(SUMMARY)
    .from(...assets)
    .line(
      gross,
      t(
        'Total wealth (Total Vermögen)',
        'Total de la fortune (Total Vermögen)',
        'Total Vermögen',
        'Totale della sostanza (Total Vermögen)',
      ),
      t(
        `The ${assets.length} asset${assets.length === 1 ? '' : 's'} added up: ${chf(gross)}.`,
        `Éléments de fortune additionnés (${assets.length})${NB}: ${chf(gross)}.`,
        `Zusammengezählt (${assets.length} Vermögenswert${assets.length === 1 ? '' : 'e'}): ${chf(gross)}.`,
        `Somma di ${assets.length} element${assets.length === 1 ? 'o' : 'i'} della sostanza: ${chf(gross)}.`,
      ),
    );
  const taxableWealth = new Trace()
    .src(SUMMARY)
    .from(grossWealth, ...less)
    .line(
      taxable,
      t(
        'Taxable wealth (steuerbares Vermögen)',
        'Fortune imposable (steuerbares Vermögen)',
        'Steuerbares Vermögen',
        'Sostanza imponibile (steuerbares Vermögen)',
      ),
      t(
        `Total wealth less the debts and the wealth deductions (${chf(-sum(less))}), never below zero: ${chf(taxable)}.`,
        `Total de la fortune moins les dettes et les déductions sur la fortune (${chf(-sum(less))}), jamais négatif${NB}: ${chf(taxable)}.`,
        `Total des Vermögens minus Schulden und Abzüge vom Vermögen (${chf(-sum(less))}), nie unter null: ${chf(taxable)}.`,
        `Totale della sostanza meno i debiti e le deduzioni sulla sostanza (${chf(-sum(less))}), mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  return { grossWealth, taxableWealth };
}

/** A tariff applied to an amount rounded down to the step: the einfache Steuer, with how. */
function tariffLine(
  param: Cited<StepTariff>,
  base: Line,
  step: Cited<number>,
  label: Text,
  what: Text,
  tariffName: Text,
  extraSources: readonly string[],
  /** A tax due for the days of a part year only (wealth). */
  py?: PartYear,
): Line {
  const tr = new Trace().from(base).src(...extraSources);
  const tariff = tr.p(param);
  const unit = tr.p(step);
  const amountTaxed = Math.floor(Math.max(0, base.amount) / unit) * unit;
  const amount = py
    ? forDaysTax(tariffFraction(tariff, amountTaxed), tariff.denominator, py, 1, 'near')
    : roundCentime(tariffFraction(tariff, amountTaxed), tariff.denominator);
  const days = py ? daysText(py) : t('', '', '', '');
  const top = stepsTotal(tariff) * 100;
  return tr.line(
    amount,
    label,
    t(
      `The ${tariffName.en} applied to ${what.en} of ${chf(base.amount)}, taken as ${chf(amountTaxed)} (in whole CHF ${unit / 100}), step by step${amountTaxed > top ? `, the part above ${chf(top)} at the last rate` : ''}${days.en}: ${chf(amount)}.`,
      `Le ${tariffName.fr} appliqué ${what.fr} de ${chf(base.amount)}, pris pour ${chf(amountTaxed)} (par tranches entières de CHF ${unit / 100}), tranche par tranche${amountTaxed > top ? `, la part au-delà de ${chf(top)} au dernier taux` : ''}${days.fr}${NB}: ${chf(amount)}.`,
      `Der ${tariffName.de} auf ${what.de} von ${chf(base.amount)}, gerechnet als ${chf(amountTaxed)} (in ganzen CHF ${unit / 100}), Stufe für Stufe${amountTaxed > top ? `, der Teil über ${chf(top)} zum letzten Satz` : ''}${days.de}: ${chf(amount)}.`,
      `La ${tariffName.it} applicata ${what.it} di ${chf(base.amount)}, preso come ${chf(amountTaxed)} (in CHF ${unit / 100} interi), scaglione per scaglione${amountTaxed > top ? `, la parte oltre ${chf(top)} all’ultima aliquota` : ''}${days.it}: ${chf(amount)}.`,
    ),
  );
}

/** A multiplier in ten-thousandths as the documents print it: 29750 -> "2.975", 1840 -> "0.184". */
export const multiple = (tenThousandths: number) => String(tenThousandths / 10_000);

/** The commune of a year, or an input error. */
export function communeOf(taxYear: BeTaxYear, bfs: number): BeCommune {
  const c = beParamsFor(taxYear).communes.value.find((x) => x.bfs === bfs);
  if (!c) throw new BeInputError(`Unknown Bern commune: BFS ${bfs}.`);
  return c;
}

export const communeRef = (c: BeCommune): CommuneRef => ({
  bfs: c.bfs,
  name: c.name,
  rate: c.rate,
});

export const CONFESSION: Record<Exclude<Confession, 'none'>, Text> = {
  reformed: t('Reformed', 'réformée', 'reformiert', 'riformata'),
  catholic: t('Roman Catholic', 'catholique romaine', 'römisch-katholisch', 'cattolica romana'),
  christ_catholic: t(
    'Christ Catholic',
    'catholique-chrétienne',
    'christkatholisch',
    'cattolica cristiana',
  ),
};

/** The highest church tax rate that could apply in the commune (for the maximum burden). */
function highestChurchRate(taxYear: BeTaxYear, c: BeCommune): number {
  const rates = (x: BeCommune) =>
    x.parishes.flatMap((p) => [p.reformed, p.catholic, p.christCatholic]);
  const own = rates(c);
  // A rate the documents give differently: any rate of the year's table bounds both values.
  const pool = own.includes(null) ? beParamsFor(taxYear).communes.value.flatMap(rates) : own;
  return Math.max(...pool.filter((v): v is number => v !== null));
}

export function assess(input: BeAssessInput): BeIccResult {
  const P = beParamsFor(input.taxYear);
  const C = communeOf(input.taxYear, input.commune);
  const items = input.incomeItems.map(asItem);
  const wealthItems = input.wealthItems.map(asItem);
  const totals = incomeTotals(items);
  const wealth = wealthTotals(wealthItems);
  const married = input.tariff === 'married';
  const tariffName = married
    ? t(
        'tariff for married couples and single parents (Art. 42 Abs. 1)',
        'barème des couples mariés et familles monoparentales (art. 42 al. 1)',
        'Tarif für Verheiratete und Alleinerziehende (Art. 42 Abs. 1)',
        'tariffa per coniugati e famiglie monoparentali (art. 42 cpv. 1)',
      )
    : t(
        'tariff for other taxpayers (Art. 42 Abs. 2)',
        'barème des autres contribuables (art. 42 al. 2)',
        'Tarif für die übrigen Steuerpflichtigen (Art. 42 Abs. 2)',
        'tariffa per gli altri contribuenti (art. 42 cpv. 2)',
      );
  const steps = tariffSteps(input.taxYear);

  // The einfache Steuer.
  const run = input.run;
  const incomeTariff = married ? P.incomeTariff.married : P.incomeTariff.other;
  const incomeLabel = t(
    'Simple tax on income (einfache Steuer, Einkommen)',
    'Impôt simple sur le revenu (einfache Steuer, Einkommen)',
    'Einfache Steuer auf dem Einkommen',
    'Imposta semplice sul reddito (einfache Steuer, Einkommen)',
  );
  const simpleIncome = run
    ? yearRateLine({
        base: totals.taxableIncome,
        year: run.year.icc!.taxableIncome,
        unit: steps.value.income,
        tariff: (c) => [tariffFraction(incomeTariff.value, c), incomeTariff.value.denominator],
        tariffName,
        decimals: BE_RATE.decimals,
        step: 1,
        round: 'near',
        label: incomeLabel,
        sources: [
          incomeTariff.source,
          steps.source,
          BE_PART_YEAR.sources.income,
          BE_RATE.source(input.taxYear),
          ...(input.tariffSources ?? []),
        ],
      })
    : tariffLine(
        incomeTariff,
        totals.taxableIncome,
        { value: steps.value.income, source: steps.source },
        incomeLabel,
        t(
          'the taxable income',
          'au revenu imposable',
          'das steuerbare Einkommen',
          'al reddito imponibile',
        ),
        tariffName,
        input.tariffSources ?? [],
      );
  const free = wealthFreeBelow(input.taxYear);
  let simpleWealth: Line;
  if (wealth.taxableWealth.amount < free.value) {
    simpleWealth = new Trace()
      .from(wealth.taxableWealth)
      .src(free.source)
      .line(
        0,
        t(
          'Simple tax on wealth (einfache Steuer, Vermögen)',
          'Impôt simple sur la fortune (einfache Steuer, Vermögen)',
          'Einfache Steuer auf dem Vermögen',
          'Imposta semplice sulla sostanza (einfache Steuer, Vermögen)',
        ),
        t(
          `Taxable wealth ${chf(wealth.taxableWealth.amount)} is under ${chf(free.value)}: no wealth tax.`,
          `Fortune imposable ${chf(wealth.taxableWealth.amount)} inférieure à ${chf(free.value)}${NB}: pas d’impôt sur la fortune.`,
          `Das steuerbare Vermögen ${chf(wealth.taxableWealth.amount)} liegt unter ${chf(free.value)}: keine Vermögenssteuer.`,
          `La sostanza imponibile ${chf(wealth.taxableWealth.amount)} è inferiore a ${chf(free.value)}: nessuna imposta sulla sostanza.`,
        ),
      );
  } else {
    simpleWealth = tariffLine(
      P.wealthTariff,
      wealth.taxableWealth,
      { value: steps.value.wealth, source: steps.source },
      t(
        'Simple tax on wealth (einfache Steuer, Vermögen)',
        'Impôt simple sur la fortune (einfache Steuer, Vermögen)',
        'Einfache Steuer auf dem Vermögen',
        'Imposta semplice sulla sostanza (einfache Steuer, Vermögen)',
      ),
      t(
        'the taxable wealth',
        'à la fortune imposable',
        'das steuerbare Vermögen',
        'alla sostanza imponibile',
      ),
      t(
        'wealth tariff (Art. 65)',
        'barème de la fortune (art. 65)',
        'Vermögenssteuertarif (Art. 65)',
        'tariffa sulla sostanza (art. 65)',
      ),
      [free.source, ...(run ? [BE_PART_YEAR.sources.wealth] : [])],
      run?.py,
    );
  }
  const simpleAmount = simpleIncome.amount + simpleWealth.amount;
  const simple = new Trace()
    .src(multipliers(input.taxYear).source)
    .from(simpleIncome, simpleWealth)
    .line(
      simpleAmount,
      t(
        'Simple tax (einfache Steuer)',
        'Impôt simple (einfache Steuer)',
        'Einfache Steuer',
        'Imposta semplice (einfache Steuer)',
      ),
      t(
        `Income ${chf(simpleIncome.amount)} + wealth ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. The canton, the commune and the church each levy a multiple of it.`,
        `Revenu ${chf(simpleIncome.amount)} + fortune ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Le canton, la commune et l’Église en prélèvent chacun un multiple.`,
        `Einkommen ${chf(simpleIncome.amount)} + Vermögen ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Kanton, Gemeinde und Kirche erheben je ein Vielfaches davon.`,
        `Reddito ${chf(simpleIncome.amount)} + sostanza ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Il Cantone, il comune e la Chiesa ne prelevano ciascuno un multiplo.`,
      ),
    );

  const scaled = (amount: number, rate: number) => roundCentime(amount * rate, 10_000);
  const ctTrace = new Trace().from(simple);
  const cantonalRate = ctTrace.p(P.cantonalRate);
  const cantonalAmount = scaled(simpleAmount, cantonalRate);
  const cantonal = ctTrace.line(
    cantonalAmount,
    t(
      'Cantonal tax (Kantonssteuer)',
      'Impôt cantonal (Kantonssteuer)',
      'Kantonssteuer',
      'Imposta cantonale (Kantonssteuer)',
    ),
    t(
      `${chf(simpleAmount)} x ${multiple(cantonalRate)} (Steueranlage ${input.taxYear}), to the centime: ${chf(cantonalAmount)}.`,
      `${chf(simpleAmount)} x ${multiple(cantonalRate)} (quotité ${input.taxYear}), au centime${NB}: ${chf(cantonalAmount)}.`,
      `${chf(simpleAmount)} x ${multiple(cantonalRate)} (Steueranlage ${input.taxYear}), auf den Rappen: ${chf(cantonalAmount)}.`,
      `${chf(simpleAmount)} x ${multiple(cantonalRate)} (Steueranlage ${input.taxYear}), al centesimo: ${chf(cantonalAmount)}.`,
    ),
  );
  const communalAmount = scaled(simpleAmount, C.rate);
  const communal = new Trace()
    .from(simple)
    .src(P.communes.source)
    .line(
      communalAmount,
      t(
        `Communal tax of ${C.name} (Gemeindesteuer)`,
        `Impôt communal de ${C.name} (Gemeindesteuer)`,
        `Gemeindesteuer von ${C.name}`,
        `Imposta comunale di ${C.name} (Gemeindesteuer)`,
      ),
      t(
        `${chf(simpleAmount)} x ${multiple(C.rate)} (the commune’s Steueranlage), to the centime: ${chf(communalAmount)}.`,
        `${chf(simpleAmount)} x ${multiple(C.rate)} (quotité de la commune), au centime${NB}: ${chf(communalAmount)}.`,
        `${chf(simpleAmount)} x ${multiple(C.rate)} (Steueranlage der Gemeinde), auf den Rappen: ${chf(communalAmount)}.`,
        `${chf(simpleAmount)} x ${multiple(C.rate)} (Steueranlage del comune), al centesimo: ${chf(communalAmount)}.`,
      ),
    );

  let church: Line | null = null;
  let churchRateUsed = 0;
  if (input.church && input.church.confession !== 'none') {
    const confession = input.church.confession;
    const rate = churchRate(C, confession, input.church.part);
    if (rate === 'part') throw new BeUnsupported(NOTE.part);
    if (rate === 'conflict') throw new BeUnsupported(NOTE.churchConflict);
    churchRateUsed = rate;
    const amount = scaled(simpleAmount, rate);
    const name = CONFESSION[confession];
    church = new Trace()
      .from(simple)
      .src(P.communes.source, churchRates(input.taxYear).source)
      .line(
        amount,
        t(
          'Church tax (Kirchensteuer)',
          'Impôt ecclésiastique (Kirchensteuer)',
          'Kirchensteuer',
          'Imposta di culto (Kirchensteuer)',
        ),
        t(
          `${chf(simpleAmount)} x ${multiple(rate)} (${name.en} church rate${C.parishes.length > 1 && input.church.part ? `, ${input.church.part}` : ''}), to the centime: ${chf(amount)}.`,
          `${chf(simpleAmount)} x ${multiple(rate)} (taux de l’Église ${name.fr}${C.parishes.length > 1 && input.church.part ? `, ${input.church.part}` : ''}), au centime${NB}: ${chf(amount)}.`,
          `${chf(simpleAmount)} x ${multiple(rate)} (Kirchensteuersatz ${name.de}${C.parishes.length > 1 && input.church.part ? `, ${input.church.part}` : ''}), auf den Rappen: ${chf(amount)}.`,
          `${chf(simpleAmount)} x ${multiple(rate)} (aliquota di culto ${name.it}${C.parishes.length > 1 && input.church.part ? `, ${input.church.part}` : ''}), al centesimo: ${chf(amount)}.`,
        ),
      );
  }

  // The maximum burden on wealth (Art. 66).
  let wealthCap: Line | null = null;
  if (simpleWealth.amount > 0) {
    const tr = new Trace().from(simpleWealth, wealth.taxableWealth);
    if (input.wealthYield) tr.from(input.wealthYield);
    const mb = tr.p(maxBurden(input.taxYear));
    const yieldAmount = Math.max(0, input.wealthYield?.amount ?? 0);
    const fromYield = roundCentime(yieldAmount * mb.yieldShareBp, 10_000);
    const floor = roundCentime(wealth.taxableWealth.amount * mb.floorBp, 10_000);
    const yearly = Math.max(fromYield, floor);
    // The tax for the days is the year's in proportion (Art. 73 Abs. 1), its maximum with it. Whether
    // the income of the days or of a year counts isn't said: not computed where it would matter.
    const allowed = run ? forDaysTax(yearly, 1, run.py, 1, 'near') : yearly;
    if (run) tr.src(BE_PART_YEAR.sources.wealth);
    const days = run ? daysText(run.py) : t('', '', '', '');
    const levied = (k: number) => scaled(simpleWealth.amount, cantonalRate + C.rate + k);
    if (
      run &&
      fromYield > floor &&
      levied(input.church ? churchRateUsed : highestChurchRate(input.taxYear, C)) > allowed
    ) {
      throw new BeUnsupported(PART_YEAR_MAXIMUM);
    }
    if (!input.church && levied(highestChurchRate(input.taxYear, C)) > allowed) {
      throw new BeUnsupported(NOTE.churchForCap);
    }
    const before = levied(churchRateUsed);
    if (before > allowed) {
      const cut = before - allowed;
      wealthCap = tr.line(
        -cut,
        t(
          'Maximum burden on wealth (Höchstbelastung)',
          'Charge maximale sur la fortune (Höchstbelastung)',
          'Höchstbelastung Vermögen',
          'Onere massimo sulla sostanza (Höchstbelastung)',
        ),
        t(
          `The wealth tax of the canton, the commune${churchRateUsed ? ' and the church' : ''} (${chf(simpleWealth.amount)} x ${multiple(cantonalRate + C.rate + churchRateUsed)} = ${chf(before)}) is above 25 % of the income from wealth (${chf(yieldAmount)}) and 2.4 per mille of the taxable wealth; it is cut to the higher of the two${days.en}, ${chf(allowed)}: ${chf(-cut)}.`,
          `L’impôt sur la fortune du canton, de la commune${churchRateUsed ? ' et de l’Église' : ''} (${chf(simpleWealth.amount)} x ${multiple(cantonalRate + C.rate + churchRateUsed)} = ${chf(before)}) dépasse 25${NB}% du rendement de la fortune (${chf(yieldAmount)}) et 2,4 pour mille de la fortune imposable${NB}; il est ramené au plus élevé des deux${days.fr}, ${chf(allowed)}${NB}: ${chf(-cut)}.`,
          `Die Vermögenssteuer von Kanton, Gemeinde${churchRateUsed ? ' und Kirche' : ''} (${chf(simpleWealth.amount)} x ${multiple(cantonalRate + C.rate + churchRateUsed)} = ${chf(before)}) liegt über 25 % des Vermögensertrags (${chf(yieldAmount)}) und über 2.4 Promille des steuerbaren Vermögens; sie wird auf den höheren der beiden Beträge gekürzt${days.de}, ${chf(allowed)}: ${chf(-cut)}.`,
          `L’imposta sulla sostanza del Cantone, del comune${churchRateUsed ? ' e della Chiesa' : ''} (${chf(simpleWealth.amount)} x ${multiple(cantonalRate + C.rate + churchRateUsed)} = ${chf(before)}) supera il 25 % del reddito della sostanza (${chf(yieldAmount)}) e il 2,4 per mille della sostanza imponibile; è ridotta al più alto dei due${days.it}, ${chf(allowed)}: ${chf(-cut)}.`,
        ),
      );
    }
  }

  const totalAmount =
    cantonalAmount + communalAmount + (church?.amount ?? 0) + (wealthCap?.amount ?? 0);
  const total = new Trace()
    .from(cantonal, communal, church ?? undefined, wealthCap ?? undefined)
    .src(multipliers(input.taxYear).source)
    .line(
      totalAmount,
      t(
        `Cantonal and communal tax${church ? ' and church tax' : ''} (Kantons- und Gemeindesteuern${church ? ', Kirchensteuer' : ''})`,
        `Impôt cantonal et communal${church ? ' et impôt ecclésiastique' : ''} (Kantons- und Gemeindesteuern${church ? ', Kirchensteuer' : ''})`,
        `Kantons- und Gemeindesteuer${church ? ' und Kirchensteuer' : ''} (Kantons- und Gemeindesteuern${church ? ', Kirchensteuer' : ''})`,
        `Imposta cantonale e comunale${church ? ' e imposta di culto' : ''} (Kantons- und Gemeindesteuern${church ? ', Kirchensteuer' : ''})`,
      ),
      t(
        `Cantonal ${chf(cantonalAmount)} + communal ${chf(communalAmount)}${church ? ` + church ${chf(church.amount)}` : ''}${wealthCap ? ` less the maximum burden cut ${chf(-wealthCap.amount)}` : ''} = ${chf(totalAmount)}.`,
        `Cantonal ${chf(cantonalAmount)} + communal ${chf(communalAmount)}${church ? ` + ecclésiastique ${chf(church.amount)}` : ''}${wealthCap ? ` moins la réduction pour charge maximale ${chf(-wealthCap.amount)}` : ''} = ${chf(totalAmount)}.`,
        `Kanton ${chf(cantonalAmount)} + Gemeinde ${chf(communalAmount)}${church ? ` + Kirche ${chf(church.amount)}` : ''}${wealthCap ? ` minus die Kürzung auf die Höchstbelastung ${chf(-wealthCap.amount)}` : ''} = ${chf(totalAmount)}.`,
        `Cantonale ${chf(cantonalAmount)} + comunale ${chf(communalAmount)}${church ? ` + Chiesa ${chf(church.amount)}` : ''}${wealthCap ? ` meno la riduzione per onere massimo ${chf(-wealthCap.amount)}` : ''} = ${chf(totalAmount)}.`,
      ),
    );

  return {
    items,
    ...totals,
    tariff: input.tariff,
    wealth: { items: wealthItems, ...wealth },
    taxes: { simpleIncome, simpleWealth, simple, cantonal, communal, church, wealthCap, total },
  };
}

// From the lines of the return to the taxes: the second half of the engine, and the part the
// official worked example checks on its own (zh-2025-guide-natuerliche-personen p. 35 to 38,
// whose lines are given as printed).
//
// Income, in the form's order (zh-2025-form-steuererklaerung-hauptformular p. 3): 199 Total der
// Einkünfte; 299 Total der Abzüge; 310 Nettoeinkommen = 199 - 299; 320 medical costs and 324
// donations, both measured on 310; 350 Reineinkommen; 370 and 372 child deductions; 390
// steuerbares Einkommen. Wealth (p. 4): 460 Total der Vermögenswerte, less 470 Schulden, is 490
// steuerbares Vermögen; Zurich has no other wealth deduction, the tariff's first step is tax free.
//
// Taxes (StG § 2, § 35, § 47, § 188, § 199 to § 202): the tariffs give the einfache Staatssteuer
// on income and on wealth; the Staatssteuer is that simple tax times the cantonal multiplier, the
// Gemeindesteuer times the commune's, the Kirchensteuer (on request) times the church's, each a
// percentage of the same simple tax; the Personalsteuer is a fixed amount per adult.
//
// Rounding, as the tax bill is made out (Weisung der Finanzdirektion über die Ausstellung von
// Steuerrechnungen, zh-na-tariff-weisung-steuerrechnungen-zstb-173-1): the taxable income is
// rounded down to CHF 100 and the taxable wealth to CHF 1,000 before the tariff (Rz 45); the
// einfache Staatssteuer on each is rounded down to whole francs (Rz 71); each tax of the canton,
// the commune and the church is rounded to 5 centimes (Rz 78). The lines of the return itself
// (390, 490) stay as declared, in whole francs.
import { chf, pct, roundTo, Trace } from './calc.js';
import {
  daysText,
  forDaysTax,
  yearRateLine,
  type Cited,
  type PartYear,
  type PartYearRun,
  text as t,
} from '@taxpresso/rules-ch';
import { pick } from './communes.js';
import { billRounding, churchSplit, multipliers, personalTax } from './law.js';
import { zhParamsFor, type ZhTaxYear } from './params.js';
import { ZH_PART_YEAR, ZH_PERSONAL_TAX_DAYS, ZH_RATE } from './part-year.js';
import { ASSETS, DEBTS, DEDUCTIONS, EXTRA, INCOME, rubric, SOCIAL } from './rubrics.js';
import { stepsTotal, tariffFraction, type StepTariff } from './tariff.js';
import type {
  CommuneRef,
  Confession,
  Item,
  ItemAmount,
  Line,
  Text,
  ZhIccResult,
  ZhTaxResult,
} from './types.js';

export class ZhInputError extends Error {}

const NB = ' ';
const FORM = 'zh-2025-form-steuererklaerung-hauptformular';

export interface ZhAssessInput {
  taxYear: ZhTaxYear;
  /** BFS number of the commune of residence on 31 December. */
  commune: number;
  communeVariant?: number;
  tariff: 'basic' | 'married';
  /** The documents that say which tariff applies, when the household needs them. */
  tariffSources?: readonly string[];
  /** Taxpayers of age who each owe the Personalsteuer: 1, or 2 for spouses. */
  adults: 1 | 2;
  /** Church tax, on request: each adult's church; the parish (1 or 2) where the table has two. */
  church?: { members: readonly Confession[]; parish?: number };
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<ZhTaxResult>;
}

/** An amount as printed, as an item with its line's label. */
export function asItem(item: Item | ItemAmount): Item {
  if ('label' in item) return item;
  const r = rubric(item.code);
  if (!r) throw new ZhInputError(`Unknown line code ${item.code} on the Zurich return.`);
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
/** Whole francs: the return takes amounts without centimes ("CHF ohne Rappen"). */
const francs = (centimes: number) => Math.floor(centimes / 100) * 100;

export interface IncomeTotals {
  grossIncome: Line;
  totalDeductions: Line;
  subtotal310: Line;
  netIncome: Line;
  taxableIncome: Line;
}

/** The totals of p. 3 of the return, in its order, from the items. */
export function incomeTotals(items: readonly Item[]): IncomeTotals {
  const src = `${FORM} p. 3`;
  const income = items.filter((i) => INCOME.has(i.code));
  const deductions = items.filter((i) => DEDUCTIONS.has(i.code));
  const extra = items.filter((i) => EXTRA.has(i.code));
  const social = items.filter((i) => SOCIAL.has(i.code));
  const unknown = items.filter(
    (i) =>
      !INCOME.has(i.code) && !DEDUCTIONS.has(i.code) && !EXTRA.has(i.code) && !SOCIAL.has(i.code),
  );
  if (unknown.length) {
    throw new ZhInputError(`Not an income line: ${unknown.map((i) => i.code).join(', ')}.`);
  }
  const gross = sum(income);
  const ded = sum(deductions);
  const s310 = gross + ded;
  const net = s310 + sum(extra);
  const taxable = Math.max(0, francs(net + sum(social)));
  const grossIncome = new Trace()
    .src(src)
    .from(...income)
    .line(
      gross,
      t(
        'Total income (Total der Einkünfte, 199)',
        'Total des revenus (Total der Einkünfte, 199)',
        'Total der Einkünfte (199)',
        'Totale dei redditi (Total der Einkünfte, 199)',
      ),
      t(
        `The ${income.length} income lines added up: ${chf(gross)}.`,
        `Les ${income.length} lignes de revenu additionnées${NB}: ${chf(gross)}.`,
        `Die ${income.length} Einkommenszeilen zusammengezählt: ${chf(gross)}.`,
        `Le ${income.length} righe di reddito sommate: ${chf(gross)}.`,
      ),
    );
  const totalDeductions = new Trace()
    .src(src)
    .from(...deductions)
    .line(
      ded,
      t(
        'Total deductions (Total der Abzüge, 299)',
        'Total des déductions (Total der Abzüge, 299)',
        'Total der Abzüge (299)',
        'Totale delle deduzioni (Total der Abzüge, 299)',
      ),
      t(
        `The ${deductions.length} deductions added up: ${chf(-ded)}.`,
        `Les ${deductions.length} déductions additionnées${NB}: ${chf(-ded)}.`,
        `Die ${deductions.length} Abzüge zusammengezählt: ${chf(-ded)}.`,
        `Le ${deductions.length} deduzioni sommate: ${chf(-ded)}.`,
      ),
    );
  const subtotal310 = new Trace()
    .src(src)
    .from(grossIncome, totalDeductions)
    .line(
      s310,
      t(
        'Net income (Nettoeinkommen, 310)',
        'Revenu net (Nettoeinkommen, 310)',
        'Nettoeinkommen (310)',
        'Reddito netto (Nettoeinkommen, 310)',
      ),
      t(
        `Total income less total deductions: ${chf(s310)}.`,
        `Total des revenus moins total des déductions${NB}: ${chf(s310)}.`,
        `Total der Einkünfte minus Total der Abzüge: ${chf(s310)}.`,
        `Totale dei redditi meno il totale delle deduzioni: ${chf(s310)}.`,
      ),
    );
  const netIncome = new Trace()
    .src(src)
    .from(subtotal310, ...extra)
    .line(
      net,
      t(
        'Income after medical costs and donations (Reineinkommen, 350)',
        'Revenu après frais médicaux et dons (Reineinkommen, 350)',
        'Reineinkommen (350)',
        'Reddito dopo spese di malattia e donazioni (Reineinkommen, 350)',
      ),
      t(
        `Line 310 less medical costs and donations${extra.length ? '' : ' (none)'}: ${chf(net)}.`,
        `Ligne 310 moins frais médicaux et dons${extra.length ? '' : ' (aucun)'}${NB}: ${chf(net)}.`,
        `Zeile 310 minus Krankheitskosten und Spenden${extra.length ? '' : ' (keine)'}: ${chf(net)}.`,
        `Riga 310 meno spese di malattia e donazioni${extra.length ? '' : ' (nessuna)'}: ${chf(net)}.`,
      ),
    );
  const taxableIncome = new Trace()
    .src(src)
    .from(netIncome, ...social)
    .line(
      taxable,
      t(
        'Taxable income (steuerbares Einkommen, 390)',
        'Revenu imposable (steuerbares Einkommen, 390)',
        'Steuerbares Einkommen (390)',
        'Reddito imponibile (steuerbares Einkommen, 390)',
      ),
      t(
        `Line 350 less the child deductions${social.length ? '' : ' (none)'}, in whole francs, never below zero: ${chf(taxable)}.`,
        `Ligne 350 moins les déductions pour enfants${social.length ? '' : ' (aucune)'}, en francs entiers, jamais négatif${NB}: ${chf(taxable)}.`,
        `Zeile 350 minus Kinderabzüge${social.length ? '' : ' (keine)'}, in ganzen Franken, nie unter null: ${chf(taxable)}.`,
        `Riga 350 meno le deduzioni per figli${social.length ? '' : ' (nessuna)'}, in franchi interi, mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  return { grossIncome, totalDeductions, subtotal310, netIncome, taxableIncome };
}

/**
 * A tariff applied to the amount rounded down to its unit (CHF 100 of income, CHF 1,000 of wealth):
 * the einfache Staatssteuer, rounded down to whole francs, with how.
 */
function tariffLine(
  param: Cited<StepTariff>,
  base: Line,
  /** The unit the base is rounded down to, in centimes. */
  unit: number,
  label: Text,
  /** What it applies to; in French with its preposition ("au revenu imposable"). */
  what: Text,
  tariffName: Text,
  extraSources: readonly string[],
  /** A tax due for the days of a part year only (wealth). */
  py?: PartYear,
): Line {
  const tr = new Trace().from(base).src(...extraSources);
  const tariff = tr.p(param);
  const rounding = tr.p(billRounding());
  const taxed = Math.floor(Math.max(0, base.amount) / unit) * unit;
  // Exact centimes x denominator; whole francs, the rest dropped.
  const amount = py
    ? forDaysTax(tariffFraction(tariff, taxed), tariff.denominator, py, rounding.simpleTax, 'down')
    : Math.floor(tariffFraction(tariff, taxed) / (tariff.denominator * rounding.simpleTax)) *
      rounding.simpleTax;
  const days = py ? daysText(py) : t('', '', '', '');
  const top = stepsTotal(tariff);
  const per = chf(unit).replace(/\.00$/, '');
  return tr.line(
    amount,
    label,
    t(
      `The ${tariffName.en} applied to ${what.en} of ${chf(base.amount)}, taken as ${chf(taxed)} (rounded down to ${per}), step by step${taxed > top * 100 ? `, the part above ${chf(top * 100)} at the top rate` : ''}${days.en}, in whole francs: ${chf(amount)}.`,
      `Le ${tariffName.fr} appliqué ${what.fr} de ${chf(base.amount)}, pris pour ${chf(taxed)} (arrondi vers le bas à ${per}), tranche par tranche${taxed > top * 100 ? `, la part au-delà de ${chf(top * 100)} au taux maximal` : ''}${days.fr}, en francs entiers${NB}: ${chf(amount)}.`,
      `Der ${tariffName.de} auf ${what.de} von ${chf(base.amount)}, gerechnet als ${chf(taxed)} (auf ${per} abgerundet), Stufe für Stufe${taxed > top * 100 ? `, der Teil über ${chf(top * 100)} zum höchsten Satz` : ''}${days.de}, in ganzen Franken: ${chf(amount)}.`,
      `La ${tariffName.it} applicata ${what.it} di ${chf(base.amount)}, preso come ${chf(taxed)} (arrotondato per difetto a ${per}), scaglione per scaglione${taxed > top * 100 ? `, la parte oltre ${chf(top * 100)} all’aliquota massima` : ''}${days.it}, in franchi interi: ${chf(amount)}.`,
    ),
  );
}

/** The commune's multiplier, or why it can't be chosen. */
export function communeRate(
  taxYear: ZhTaxYear,
  bfs: number,
  variant?: number,
):
  | { ref: CommuneRef & { rate: number }; choices?: undefined }
  | { ref?: undefined; choices: readonly number[] } {
  const c = zhParamsFor(taxYear).communes.value.find((x) => x.bfs === bfs);
  if (!c) throw new ZhInputError(`Unknown Zurich commune: BFS ${bfs}.`);
  const rate = pick(c.rates, variant);
  if (rate === undefined) return { choices: c.rates };
  return { ref: { bfs: c.bfs, name: c.name, rate } };
}

/** The church multiplier for one confession in the commune, or undefined when the parish is needed. */
export function churchRate(
  taxYear: ZhTaxYear,
  bfs: number,
  confession: Confession,
  parish?: number,
): number | undefined {
  if (confession === 'none') return 0;
  const c = zhParamsFor(taxYear).communes.value.find((x) => x.bfs === bfs)!;
  const values =
    confession === 'reformed'
      ? c.reformed
      : confession === 'catholic'
        ? c.catholic
        : c.christCatholic;
  return pick(values, parish);
}

export const CONFESSION: Record<Exclude<Confession, 'none'>, Text> = {
  reformed: t('Reformed', 'réformée', 'reformiert', 'riformata'),
  catholic: t('Catholic', 'catholique', 'katholisch', 'cattolica'),
  christ_catholic: t(
    'Christ Catholic',
    'catholique-chrétienne',
    'christkatholisch',
    'cattolica cristiana',
  ),
};

export function assess(input: ZhAssessInput): ZhIccResult {
  const P = zhParamsFor(input.taxYear);
  const commune = communeRate(input.taxYear, input.commune, input.communeVariant);
  if (!commune.ref) {
    throw new ZhInputError(
      `This commune has several multipliers (${commune.choices.join(', ')} %): say which part applies.`,
    );
  }
  const C = commune.ref;
  const items = input.incomeItems.map(asItem);
  const wealthItems = input.wealthItems.map(asItem);
  const totals = incomeTotals(items);
  const married = input.tariff === 'married';
  const tariffSources = input.tariffSources ?? [];
  const tariffName = married
    ? t(
        'married tariff (Verheiratetentarif)',
        'barème des personnes mariées (Verheiratetentarif)',
        'Verheiratetentarif',
        'tariffa per coniugati (Verheiratetentarif)',
      )
    : t(
        'basic tariff (Grundtarif)',
        'barème de base (Grundtarif)',
        'Grundtarif',
        'tariffa di base (Grundtarif)',
      );

  // Wealth.
  const assets = wealthItems.filter((i) => ASSETS.has(i.code));
  const debts = wealthItems.filter((i) => DEBTS.has(i.code));
  const unknown = wealthItems.filter((i) => !ASSETS.has(i.code) && !DEBTS.has(i.code));
  if (unknown.length) {
    throw new ZhInputError(`Not a wealth line: ${unknown.map((i) => i.code).join(', ')}.`);
  }
  const gross = sum(assets);
  const taxableWealthAmount = Math.max(0, francs(gross + sum(debts)));
  const grossWealth = new Trace()
    .src(`${FORM} p. 4`)
    .from(...assets)
    .line(
      gross,
      t(
        'Total assets (Total der Vermögenswerte, 460)',
        'Total de la fortune (Total der Vermögenswerte, 460)',
        'Total der Vermögenswerte (460)',
        'Totale della sostanza (Total der Vermögenswerte, 460)',
      ),
      t(
        `The ${assets.length} asset${assets.length === 1 ? '' : 's'} added up: ${chf(gross)}.`,
        `Éléments de fortune additionnés (${assets.length})${NB}: ${chf(gross)}.`,
        `Zusammengezählt (${assets.length} Vermögenswert${assets.length === 1 ? '' : 'e'}): ${chf(gross)}.`,
        `Somma di ${assets.length} element${assets.length === 1 ? 'o' : 'i'} della sostanza: ${chf(gross)}.`,
      ),
    );
  const taxableWealth = new Trace()
    .src(`${FORM} p. 4`)
    .from(grossWealth, ...debts)
    .line(
      taxableWealthAmount,
      t(
        'Taxable wealth (steuerbares Vermögen, 490)',
        'Fortune imposable (steuerbares Vermögen, 490)',
        'Steuerbares Vermögen (490)',
        'Sostanza imponibile (steuerbares Vermögen, 490)',
      ),
      t(
        `Total assets less debts (${chf(-sum(debts))}), in whole francs, never below zero: ${chf(taxableWealthAmount)}.`,
        `Total de la fortune moins les dettes (${chf(-sum(debts))}), en francs entiers, jamais négatif${NB}: ${chf(taxableWealthAmount)}.`,
        `Total der Vermögenswerte minus Schulden (${chf(-sum(debts))}), in ganzen Franken, nie unter null: ${chf(taxableWealthAmount)}.`,
        `Totale della sostanza meno i debiti (${chf(-sum(debts))}), in franchi interi, mai sotto zero: ${chf(taxableWealthAmount)}.`,
      ),
    );

  // The einfache Staatssteuer.
  const rounding = billRounding().value;
  const run = input.run;
  const py = run?.py;
  const incomeTariff = married ? P.incomeTariff.married : P.incomeTariff.basic;
  const incomeLabel = t(
    'Simple tax on income (einfache Staatssteuer, Einkommen)',
    'Impôt simple sur le revenu (einfache Staatssteuer, Einkommen)',
    'Einfache Staatssteuer auf dem Einkommen',
    'Imposta semplice sul reddito (einfache Staatssteuer, Einkommen)',
  );
  const simpleIncome = run
    ? yearRateLine({
        base: totals.taxableIncome,
        year: run.year.icc!.taxableIncome,
        unit: rounding.income,
        tariff: (c) => [tariffFraction(incomeTariff.value, c), incomeTariff.value.denominator],
        tariffName,
        decimals: ZH_RATE.decimals,
        rateRound: 'down',
        step: rounding.simpleTax,
        round: 'down',
        label: incomeLabel,
        sources: [
          incomeTariff.source,
          ZH_PART_YEAR.sources.income,
          ZH_RATE.source,
          billRounding().source,
          ...tariffSources,
        ],
      })
    : tariffLine(
        incomeTariff,
        totals.taxableIncome,
        rounding.income,
        incomeLabel,
        t(
          'the taxable income',
          'au revenu imposable',
          'das steuerbare Einkommen',
          'al reddito imponibile',
        ),
        tariffName,
        tariffSources,
      );
  const simpleWealth = tariffLine(
    married ? P.wealthTariff.married : P.wealthTariff.basic,
    taxableWealth,
    rounding.wealth,
    t(
      'Simple tax on wealth (einfache Staatssteuer, Vermögen)',
      'Impôt simple sur la fortune (einfache Staatssteuer, Vermögen)',
      'Einfache Staatssteuer auf dem Vermögen',
      'Imposta semplice sulla sostanza (einfache Staatssteuer, Vermögen)',
    ),
    t(
      'the taxable wealth',
      'à la fortune imposable',
      'das steuerbare Vermögen',
      'alla sostanza imponibile',
    ),
    tariffName,
    [...tariffSources, ...(py ? [ZH_PART_YEAR.sources.wealth] : [])],
    py,
  );
  const simpleAmount = simpleIncome.amount + simpleWealth.amount;
  const simple = new Trace()
    .src(multipliers(input.taxYear).source)
    .from(simpleIncome, simpleWealth)
    .line(
      simpleAmount,
      t(
        'Simple tax (einfache Staatssteuer)',
        'Impôt simple (einfache Staatssteuer)',
        'Einfache Staatssteuer',
        'Imposta semplice (einfache Staatssteuer)',
      ),
      t(
        `Income ${chf(simpleIncome.amount)} + wealth ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. The canton, the commune and the churches each levy a percentage of it.`,
        `Revenu ${chf(simpleIncome.amount)} + fortune ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Le canton, la commune et les Églises en prélèvent chacun un pourcentage.`,
        `Einkommen ${chf(simpleIncome.amount)} + Vermögen ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Der Kanton, die Gemeinde und die Kirchen erheben je einen Prozentsatz davon.`,
        `Reddito ${chf(simpleIncome.amount)} + sostanza ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Il Cantone, il comune e le Chiese ne prelevano ciascuno una percentuale.`,
      ),
    );

  const scaled = (rateBp: number) => roundTo(simpleAmount * rateBp, 10_000, rounding.tax);
  const ctTrace = new Trace().from(simple).src(billRounding().source);
  const cantonalRate = ctTrace.p(P.cantonalRate);
  const cantonalAmount = scaled(cantonalRate * 100);
  const cantonal = ctTrace.line(
    cantonalAmount,
    t(
      'Cantonal tax (Staatssteuer)',
      'Impôt cantonal (Staatssteuer)',
      'Staatssteuer',
      'Imposta cantonale (Staatssteuer)',
    ),
    t(
      `${chf(simpleAmount)} x ${pct(cantonalRate)} (Staatssteuerfuss ${input.taxYear}), to 5 centimes: ${chf(cantonalAmount)}.`,
      `${chf(simpleAmount)} x ${pct(cantonalRate)} (Staatssteuerfuss ${input.taxYear}), à 5 centimes près${NB}: ${chf(cantonalAmount)}.`,
      `${chf(simpleAmount)} x ${pct(cantonalRate)} (Staatssteuerfuss ${input.taxYear}), auf 5 Rappen: ${chf(cantonalAmount)}.`,
      `${chf(simpleAmount)} x ${pct(cantonalRate)} (Staatssteuerfuss ${input.taxYear}), a 5 centesimi: ${chf(cantonalAmount)}.`,
    ),
  );
  const cmTrace = new Trace().from(simple).src(P.communes.source, billRounding().source);
  const communalAmount = scaled(C.rate * 100);
  const communal = cmTrace.line(
    communalAmount,
    t(
      `Communal tax of ${C.name} (Gemeindesteuer)`,
      `Impôt communal de ${C.name} (Gemeindesteuer)`,
      `Gemeindesteuer von ${C.name}`,
      `Imposta comunale di ${C.name} (Gemeindesteuer)`,
    ),
    t(
      `${chf(simpleAmount)} x ${pct(C.rate)} (Gemeindesteuerfuss without church tax), to 5 centimes: ${chf(communalAmount)}.`,
      `${chf(simpleAmount)} x ${pct(C.rate)} (Gemeindesteuerfuss sans impôt ecclésiastique), à 5 centimes près${NB}: ${chf(communalAmount)}.`,
      `${chf(simpleAmount)} x ${pct(C.rate)} (Gemeindesteuerfuss ohne Kirchensteuer), auf 5 Rappen: ${chf(communalAmount)}.`,
      `${chf(simpleAmount)} x ${pct(C.rate)} (Gemeindesteuerfuss senza imposta di culto), a 5 centesimi: ${chf(communalAmount)}.`,
    ),
  );

  let church: Line | null = null;
  const members = (input.church?.members ?? []).filter((m) => m !== 'none');
  if (input.church && members.length) {
    const chTrace = new Trace().from(simple).src(P.communes.source, billRounding().source);
    const split = input.adults === 2 ? chTrace.p(churchSplit(input.taxYear)).spouseShareBp : 10_000;
    let bp = 0;
    const parts: Text[] = [];
    for (const m of members) {
      const rate = churchRate(input.taxYear, input.commune, m, input.church.parish);
      if (rate === undefined) {
        throw new ZhInputError(
          `${C.name} has two ${CONFESSION[m].en} parishes with different multipliers: say which (parish 1 or 2).`,
        );
      }
      bp += (rate * 100 * split) / 10_000;
      const name = CONFESSION[m];
      parts.push(
        split === 10_000
          ? t(
              `${name.en} ${pct(rate)}`,
              `${name.fr} ${pct(rate)}`,
              `${name.de} ${pct(rate)}`,
              `${name.it} ${pct(rate)}`,
            )
          : t(
              `half of ${name.en} ${pct(rate)}`,
              `la moitié de ${name.fr} ${pct(rate)}`,
              `die Hälfte von ${name.de} ${pct(rate)}`,
              `la metà di ${name.it} ${pct(rate)}`,
            ),
      );
    }
    const amount = scaled(bp);
    church = chTrace.line(
      amount,
      t(
        'Church tax (Kirchensteuer)',
        'Impôt ecclésiastique (Kirchensteuer)',
        'Kirchensteuer',
        'Imposta di culto (Kirchensteuer)',
      ),
      t(
        `${chf(simpleAmount)} x ${parts.map((p) => p.en).join(' + ')} = ${pct(bp / 100)}, to 5 centimes: ${chf(amount)}.`,
        `${chf(simpleAmount)} x ${parts.map((p) => p.fr).join(' + ')} = ${pct(bp / 100)}, à 5 centimes près${NB}: ${chf(amount)}.`,
        `${chf(simpleAmount)} x ${parts.map((p) => p.de).join(' + ')} = ${pct(bp / 100)}, auf 5 Rappen: ${chf(amount)}.`,
        `${chf(simpleAmount)} x ${parts.map((p) => p.it).join(' + ')} = ${pct(bp / 100)}, a 5 centesimi: ${chf(amount)}.`,
      ),
    );
  }

  const ptTrace = new Trace();
  const perPerson = ptTrace.p(personalTax(input.taxYear)).perPerson;
  const ptAmount = py
    ? forDaysTax(perPerson * input.adults, 1, py, rounding.tax, 'near')
    : perPerson * input.adults;
  if (py) ptTrace.src(ZH_PERSONAL_TAX_DAYS);
  const ptDays = py ? daysText(py) : t('', '', '', '');
  const personal = ptTrace.line(
    ptAmount,
    t(
      'Personal tax (Personalsteuer)',
      'Taxe personnelle (Personalsteuer)',
      'Personalsteuer',
      'Imposta personale (Personalsteuer)',
    ),
    t(
      `${chf(perPerson)} a year for each taxpayer of age${input.adults === 2 ? ', and spouses each owe it' : ''}${ptDays.en}: ${chf(ptAmount)}.`,
      `${chf(perPerson)} par an et par contribuable majeur${input.adults === 2 ? ', due par chacun des époux' : ''}${ptDays.fr}${NB}: ${chf(ptAmount)}.`,
      `${chf(perPerson)} pro Jahr für jede volljährige steuerpflichtige Person${input.adults === 2 ? ', und beide Ehegatten schulden sie' : ''}${ptDays.de}: ${chf(ptAmount)}.`,
      `${chf(perPerson)} all’anno per ogni contribuente maggiorenne${input.adults === 2 ? ', e la deve ciascuno dei coniugi' : ''}${ptDays.it}: ${chf(ptAmount)}.`,
    ),
  );

  const totalAmount = cantonalAmount + communalAmount + (church?.amount ?? 0) + ptAmount;
  const total = new Trace()
    .from(cantonal, communal, church ?? undefined, personal)
    .src(multipliers(input.taxYear).source)
    .line(
      totalAmount,
      t(
        'Cantonal and communal tax (Staats- und Gemeindesteuern)',
        'Impôt cantonal et communal (Staats- und Gemeindesteuern)',
        'Staats- und Gemeindesteuern',
        'Imposta cantonale e comunale (Staats- und Gemeindesteuern)',
      ),
      t(
        `Cantonal ${chf(cantonalAmount)} + communal ${chf(communalAmount)}${church ? ` + church ${chf(church.amount)}` : ''} + personal tax ${chf(ptAmount)} = ${chf(totalAmount)}.`,
        `Cantonal ${chf(cantonalAmount)} + communal ${chf(communalAmount)}${church ? ` + ecclésiastique ${chf(church.amount)}` : ''} + taxe personnelle ${chf(ptAmount)} = ${chf(totalAmount)}.`,
        `Kanton ${chf(cantonalAmount)} + Gemeinde ${chf(communalAmount)}${church ? ` + Kirche ${chf(church.amount)}` : ''} + Personalsteuer ${chf(ptAmount)} = ${chf(totalAmount)}.`,
        `Cantonale ${chf(cantonalAmount)} + comunale ${chf(communalAmount)}${church ? ` + Chiesa ${chf(church.amount)}` : ''} + imposta personale ${chf(ptAmount)} = ${chf(totalAmount)}.`,
      ),
    );

  return {
    items,
    ...totals,
    tariff: input.tariff,
    wealth: { items: wealthItems, grossWealth, taxableWealth },
    taxes: {
      simpleIncome,
      simpleWealth,
      simple,
      cantonal,
      communal,
      church,
      personalTax: personal,
      total,
    },
  };
}

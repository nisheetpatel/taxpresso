// From the lines of the return to the taxes: the second half of the engine.
//
// Income (StG § 28 to § 37): the income lines are the total; less the deductions they are the
// Nettoeinkommen; less the illness costs and the donations, which are measured on it, the
// Reineinkommen; less the social deductions, the taxable income, in whole francs, never below zero.
// Wealth (§ 41 to § 54): the assets less the debts are the Reinvermögen; less the tax-free amounts,
// the taxable wealth.
//
// Taxes (§ 6, § 37, § 54, § 222): the tariff gives the einfache Steuer on the taxable income in whole
// CHF 100, at the rate of half of it with Vollsplitting, and on the taxable wealth; the canton, the
// commune with its schools and, for its members, the church each levy their multiplier on it. The
// tax credit for minor children comes off the result (§ 188a).
import {
  chf,
  roundTo,
  Trace,
  daysText,
  forDaysTax,
  yearRateLine,
  type PartYearRun,
  text as t,
  decimals,
  type TextLang,
} from '@taxpresso/rules-ch';
import { communeByBfs, type TgCommune } from './communes.js';
import {
  communeAtYearEnd,
  churchRule,
  creditRule,
  familySituation,
  leastCollected,
  multipliedTax,
  splittingRule,
  tariffRounding,
} from './law.js';
import { tgParamsFor, type TgTaxYear } from './params.js';
import {
  ALLOWANCES,
  ASSETS,
  DEBTS,
  DEDUCTIONS,
  INCOME,
  NET_DEDUCTIONS,
  rubric,
  SOCIAL,
  wealthRubric,
} from './rubrics.js';
import { fourDecimals, incomeTariffTax, wealthTariffTax } from './tariff.js';
import type {
  TgTaxResult,
  ChurchShare,
  CommuneRef,
  Item,
  ItemAmount,
  Line,
  TgIccResult,
  Text,
} from './types.js';
import { TG_PART_YEAR } from './part-year.js';

export class TgInputError extends Error {}

const NB = '\u00a0';

const LAW = 'tg-na-law-steuergesetz';

/** Hundredths of a percent as a percentage: 14200 -> "142 %", 1650 -> "16.5 %" ("16,5 %"). */
export const pc = (hundredths: number, lang: TextLang) => {
  const s = String(hundredths / 100);
  return `${decimals(s, lang)}${NB}%`;
};
/** A tariff's rate to four decimals, as the annex prints it: "4.7917 %" ("4,7917 %"). */
const ratePercent = (rate: { num: number; den: number }, lang: TextLang) =>
  `${decimals(fourDecimals(rate), lang)}${NB}%`;
/** 12200 -> "12’200". */
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
/** Nearest 5 centimes of amount x hundredths of a percent x share percent (the multipliers). */
export const percentOf = (amount: number, hundredths: number, share = 100) =>
  roundTo(amount * hundredths * share, 1_000_000, 5);
const sum = (items: readonly { amount: number }[]) => items.reduce((s, i) => s + i.amount, 0);
const of = (items: readonly Item[], codes: ReadonlySet<string>) =>
  items.filter((i) => codes.has(i.code));
const francs = (centimes: number) => Math.floor(Math.max(0, centimes) / 100) * 100;

export interface TgAssessInput {
  taxYear: TgTaxYear;
  /** The commune of residence on 31 December, by its federal number. */
  communeBfs: number;
  /** Vollsplitting (married couple, or single parent living with children they mainly support). */
  splitting: boolean;
  /** Documents that say how the household was found to have Vollsplitting or the children. */
  familySources?: readonly string[];
  /** The church tax's shares, or null: not asked for or no member. */
  church?: readonly ChurchShare[] | null;
  /** The illness costs and their excess, from ./compute.ts; null or absent without costs. */
  medical?: TgIccResult['medical'];
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
  /** The tax credit for minor children, before its limit, in centimes (./compute.ts). */
  childCredit?: { amount: number; how: Text; sources: readonly string[] } | null;
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<TgTaxResult>;
}

/** An amount as printed, as an item with its line's label. */
function asItem(item: Item | ItemAmount, wealth: boolean): Item {
  if ('label' in item) return item;
  const r = wealth ? wealthRubric(item.code) : rubric(item.code);
  if (!r) throw new TgInputError(`Unknown ${wealth ? 'wealth ' : ''}line code ${item.code}.`);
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

/** The subtotals of the return from the items so far (the later lines may still be missing). */
export function subtotals(items: readonly { code: string; amount: number }[]) {
  const pick = (codes: ReadonlySet<string>) => items.filter((i) => codes.has(i.code));
  const gross = sum(pick(INCOME));
  const deductions = -sum(pick(DEDUCTIONS));
  const netBase = gross - deductions;
  const net = netBase + sum(pick(NET_DEDUCTIONS));
  const beforeRounding = net + sum(pick(SOCIAL));
  return { gross, deductions, netBase, net, beforeRounding };
}

function only(items: readonly Item[], groups: readonly ReadonlySet<string>[], what: string) {
  const unknown = items.filter((i) => !groups.some((g) => g.has(i.code)));
  if (unknown.length) {
    throw new TgInputError(`Not ${what}: ${unknown.map((i) => i.code).join(', ')}.`);
  }
}

/** The commune of a year, or an input error. */
export function communeOf(taxYear: TgTaxYear, bfs: number): TgCommune {
  const c = communeByBfs(taxYear, bfs);
  if (!c) throw new TgInputError(`Unknown Thurgau commune for ${taxYear}: ${bfs}.`);
  return c;
}

/** The commune reference of a result: its number, its name and its multiplier. */
export function communeRef(taxYear: TgTaxYear, bfs: number): CommuneRef {
  const c = communeOf(taxYear, bfs);
  return { bfs: c.bfs, name: c.name, rate: c.rate };
}

export const CHURCH_NAME: Record<ChurchShare['confession'], Text> = {
  catholic: t('Roman Catholic', 'catholique romaine', 'römisch-katholisch', 'cattolica romana'),
  reformed: t('Evangelical', 'évangélique', 'evangelisch', 'evangelica'),
};

export function assess(input: TgAssessInput): TgIccResult {
  const y = input.taxYear;
  const P = tgParamsFor(y);
  const C = communeOf(y, input.communeBfs);
  const items = input.incomeItems.map(asIncomeItem);
  const wealthItems = input.wealthItems.map(asWealthItem);
  only(items, [INCOME, DEDUCTIONS, NET_DEDUCTIONS, SOCIAL], 'an income line');
  only(wealthItems, [ASSETS, DEBTS, ALLOWANCES], 'a wealth line');
  const s = subtotals(items);

  // Income: the totals of the return.
  const incomeLines = of(items, INCOME);
  const deductionLines = of(items, DEDUCTIONS);
  const netLines = of(items, NET_DEDUCTIONS);
  const socialLines = of(items, SOCIAL);
  const grossIncome = new Trace()
    .src(`${LAW} § 18 (p. 8)`)
    .from(...incomeLines)
    .line(
      s.gross,
      {
        ...t('Total income', 'Total des revenus', 'Total der Einkünfte', 'Totale dei redditi'),
        de: 'Total der Einkünfte',
      },
      t(
        `The ${incomeLines.length} income line${incomeLines.length === 1 ? '' : 's'} added up: ${chf(s.gross)}.`,
        `Lignes de revenu additionnées (${incomeLines.length})${NB}: ${chf(s.gross)}.`,
        `Zusammengezählt (${incomeLines.length} Einkommenszeile${incomeLines.length === 1 ? '' : 'n'}): ${chf(s.gross)}.`,
        `Somma di ${incomeLines.length} rig${incomeLines.length === 1 ? 'a' : 'he'} di reddito: ${chf(s.gross)}.`,
      ),
    );
  const totalDeductions = new Trace()
    .src(`${LAW} § 28 (p. 16)`)
    .from(...deductionLines)
    .line(
      s.deductions,
      {
        ...t('Total deductions', 'Total des déductions', 'Total der Abzüge', 'Totale deduzioni'),
        de: 'Total der Abzüge',
      },
      t(
        `The professional costs and the general deductions added up: ${chf(s.deductions)}.`,
        `Les frais professionnels et les déductions générales additionnés${NB}: ${chf(s.deductions)}.`,
        `Die Berufskosten und die allgemeinen Abzüge zusammengezählt: ${chf(s.deductions)}.`,
        `Le spese professionali e le deduzioni generali sommate: ${chf(s.deductions)}.`,
      ),
    );
  const netIncomeBase = new Trace()
    .src('tg-na-stp-34-20-krankheitskosten; tg-na-stp-34-23-zuwendungen (2.2)')
    .from(grossIncome, totalDeductions)
    .line(
      s.netBase,
      {
        ...t(
          'Net income (Nettoeinkommen)',
          'Revenu net (Nettoeinkommen)',
          'Nettoeinkommen',
          'Reddito netto (Nettoeinkommen)',
        ),
        de: 'Nettoeinkommen',
      },
      t(
        `${chf(s.gross)} less ${chf(s.deductions)}: ${chf(s.netBase)}.`,
        `${chf(s.gross)} moins ${chf(s.deductions)}${NB}: ${chf(s.netBase)}.`,
        `${chf(s.gross)} minus ${chf(s.deductions)}: ${chf(s.netBase)}.`,
        `${chf(s.gross)} meno ${chf(s.deductions)}: ${chf(s.netBase)}.`,
      ),
    );
  const netIncome = new Trace()
    .src(`${LAW} § 28 (p. 16) and § 36 Abs. 1 (p. 20)`)
    .from(netIncomeBase, ...netLines)
    .line(
      s.net,
      {
        ...t(
          'Income after the deductions (Reineinkommen)',
          'Revenu après les déductions (Reineinkommen)',
          'Reineinkommen',
          'Reddito dopo le deduzioni (Reineinkommen)',
        ),
        de: 'Reineinkommen',
      },
      t(
        `${chf(s.netBase)} less illness costs and donations (${chf(-sum(netLines))}): ${chf(s.net)}.`,
        `${chf(s.netBase)} moins frais de maladie et dons (${chf(-sum(netLines))})${NB}: ${chf(s.net)}.`,
        `${chf(s.netBase)} minus Krankheitskosten und Spenden (${chf(-sum(netLines))}): ${chf(s.net)}.`,
        `${chf(s.netBase)} meno spese per malattia e donazioni (${chf(-sum(netLines))}): ${chf(s.net)}.`,
      ),
    );
  const taxable = francs(s.beforeRounding);
  const taxableIncome = new Trace()
    .src(`${LAW} § 36 (p. 20)`, familySituation.source)
    .from(netIncome, ...socialLines)
    .line(
      taxable,
      {
        ...t('Taxable income', 'Revenu imposable', 'Steuerbares Einkommen', 'Reddito imponibile'),
        de: 'Steuerbares Einkommen',
      },
      t(
        `${chf(s.net)} less the social deductions (${chf(-sum(socialLines))}), in whole francs, never below zero: ${chf(taxable)}.`,
        `${chf(s.net)} moins les déductions sociales (${chf(-sum(socialLines))}), en francs entiers, jamais négatif${NB}: ${chf(taxable)}.`,
        `${chf(s.net)} minus die Sozialabzüge (${chf(-sum(socialLines))}), in ganzen Franken, nie unter null: ${chf(taxable)}.`,
        `${chf(s.net)} meno le deduzioni sociali (${chf(-sum(socialLines))}), in franchi interi, mai sotto zero: ${chf(taxable)}.`,
      ),
    );

  // The rate and the einfache Steuer on income, on the taxable income in whole CHF 100 (the annex
  // to the law, tg-2026-tariff-einfache-steuer p. 1 and 94).
  const f = P.income.value;
  const trRate = new Trace().from(taxableIncome).src(...(input.familySources ?? []));
  trRate.p(P.income);
  const step = trRate.p(tariffRounding).income;
  const tariffIncome = Math.floor(taxable / step) * step;
  const tariff = incomeTariffTax(f, tariffIncome, input.splitting);
  if (input.splitting) trRate.p(splittingRule);
  // For part of a year, the rate is the one of the full year's income (§ 55 Abs. 3).
  const run = input.run;
  const rateIncome = run
    ? run.year.icc!.rateIncome
    : trRate.line(
        tariff.rateIncome * 100,
        t(
          'Income that sets the rate',
          'Revenu déterminant le taux',
          'Satzbestimmendes Einkommen',
          'Reddito determinante per l’aliquota',
        ),
        input.splitting
          ? t(
              `The tax is computed on the taxable income rounded down to 100 francs: ${chf(tariffIncome)}. Vollsplitting (married couple or single parent): half of it, rounded down to 100 francs: ${chf(tariff.rateIncome * 100)}.`,
              `L’impôt est calculé sur le revenu imposable arrondi à la centaine de francs inférieure${NB}: ${chf(tariffIncome)}. Vollsplitting (couple marié ou famille monoparentale)${NB}: la moitié de ce montant, arrondie à la centaine de francs inférieure${NB}: ${chf(tariff.rateIncome * 100)}.`,
              `Die Steuer wird auf dem steuerbaren Einkommen berechnet, auf 100 Franken abgerundet: ${chf(tariffIncome)}. Vollsplitting (Ehepaar oder Einelternfamilie): die Hälfte davon, auf 100 Franken abgerundet: ${chf(tariff.rateIncome * 100)}.`,
              `L’imposta è calcolata sul reddito imponibile arrotondato ai 100 franchi inferiori: ${chf(tariffIncome)}. Vollsplitting (coppia sposata o famiglia monoparentale): la metà di questo importo, arrotondata ai 100 franchi inferiori: ${chf(tariff.rateIncome * 100)}.`,
            )
          : t(
              `The taxable income, rounded down to 100 francs: ${chf(tariff.rateIncome * 100)}.`,
              `Le revenu imposable, arrondi à la centaine de francs inférieure${NB}: ${chf(tariff.rateIncome * 100)}.`,
              `Das steuerbare Einkommen, auf 100 Franken abgerundet: ${chf(tariff.rateIncome * 100)}.`,
              `Il reddito imponibile, arrotondato ai 100 franchi inferiori: ${chf(tariff.rateIncome * 100)}.`,
            ),
      );
  const trSimple = new Trace().from(rateIncome, taxableIncome);
  trSimple.p(P.income);
  trSimple.p(tariffRounding);
  const simpleLabel = {
    ...t(
      'Simple tax on income (einfache Steuer)',
      'Impôt simple sur le revenu (einfache Steuer)',
      'Einfache Steuer auf dem Einkommen',
      'Imposta semplice sul reddito (einfache Steuer)',
    ),
    de: 'Einfache Steuer vom Einkommen',
  };
  const simpleIncome = run
    ? yearRateLine({
        base: taxableIncome,
        year: run.year.icc!.taxableIncome,
        unit: step,
        tariff: (c) => {
          const { rate } = incomeTariffTax(f, c, input.splitting);
          return [c * rate.num, rate.den];
        },
        tariffName: input.splitting
          ? t(
              'tariff with Vollsplitting (StG § 37)',
              'barème avec Vollsplitting (StG § 37)',
              'Tarif mit Vollsplitting (StG § 37)',
              'tariffa con Vollsplitting (StG § 37)',
            )
          : t('tariff (StG § 37)', 'barème (StG § 37)', 'Tarif (StG § 37)', 'tariffa (StG § 37)'),
        step: 5,
        round: 'near',
        label: simpleLabel,
        sources: [
          P.income.source,
          tariffRounding.source,
          ...(input.splitting ? [splittingRule.source] : []),
          TG_PART_YEAR.sources.income,
          ...(input.familySources ?? []),
        ],
      })
    : trSimple.line(
        tariff.tax,
        simpleLabel,
        tariff.tax === 0
          ? t(
              `The rate at ${chf(tariff.rateIncome * 100)} is zero (the first CHF ${thousands(f.brackets[0]![0])} are taxed at 0 percent): no income tax.`,
              `Le taux à ${chf(tariff.rateIncome * 100)} est nul (les premiers CHF ${thousands(f.brackets[0]![0])} sont imposés à 0${NB}%)${NB}: pas d’impôt sur le revenu.`,
              `Der Satz bei ${chf(tariff.rateIncome * 100)} ist null (die ersten CHF ${thousands(f.brackets[0]![0])} werden zu 0 Prozent besteuert): keine Einkommenssteuer.`,
              `L’aliquota a ${chf(tariff.rateIncome * 100)} è zero (i primi CHF ${thousands(f.brackets[0]![0])} sono imposti allo 0 percento): nessuna imposta sul reddito.`,
            )
          : t(
              `The tariff at ${chf(tariff.rateIncome * 100)} gives a rate of ${ratePercent(tariff.rate, 'en')}; ${chf(tariffIncome)} (the taxable income in whole CHF 100) at that rate, to 5 centimes: ${chf(tariff.tax)}.`,
              `Le tarif à ${chf(tariff.rateIncome * 100)} donne un taux de ${ratePercent(tariff.rate, 'fr')}${NB}; ${chf(tariffIncome)} (le revenu imposable par CHF 100 entiers) à ce taux, à 5 centimes près${NB}: ${chf(tariff.tax)}.`,
              `Der Tarif bei ${chf(tariff.rateIncome * 100)} ergibt einen Satz von ${ratePercent(tariff.rate, 'de')}; ${chf(tariffIncome)} (das steuerbare Einkommen in ganzen CHF 100) zu diesem Satz, auf 5 Rappen: ${chf(tariff.tax)}.`,
              `La tariffa a ${chf(tariff.rateIncome * 100)} dà un’aliquota di ${ratePercent(tariff.rate, 'it')}; ${chf(tariffIncome)} (il reddito imponibile in CHF 100 interi) a questa aliquota, a 5 centesimi: ${chf(tariff.tax)}.`,
            ),
      );

  // Wealth.
  const assets = of(wealthItems, ASSETS);
  const debts = of(wealthItems, DEBTS);
  const allowances = of(wealthItems, ALLOWANCES);
  const grossAmount = sum(assets);
  const grossWealth = new Trace()
    .src(`${LAW} § 43 (p. 24)`)
    .from(...assets)
    .line(
      grossAmount,
      {
        ...t('Total wealth', 'Total de la fortune', 'Total Vermögen', 'Totale della sostanza'),
        de: 'Total der Aktiven',
      },
      t(
        `The ${assets.length} asset${assets.length === 1 ? '' : 's'} added up: ${chf(grossAmount)}.`,
        `Eléments de fortune additionnés (${assets.length})${NB}: ${chf(grossAmount)}.`,
        `Zusammengezählt (${assets.length} Vermögenswert${assets.length === 1 ? '' : 'e'}): ${chf(grossAmount)}.`,
        `Somma di ${assets.length} element${assets.length === 1 ? 'o' : 'i'} della sostanza: ${chf(grossAmount)}.`,
      ),
    );
  const netAmount = grossAmount + sum(debts);
  const netWealth = new Trace()
    .src(`${LAW} § 41 (p. 23) and § 49 (p. 25)`)
    .from(grossWealth, ...debts)
    .line(
      netAmount,
      {
        ...t('Net wealth', 'Fortune nette', 'Nettovermögen', 'Sostanza netta'),
        de: 'Reinvermögen',
      },
      t(
        `Total wealth less the debts (${chf(-sum(debts))}): ${chf(netAmount)}.`,
        `Total de la fortune moins les dettes (${chf(-sum(debts))})${NB}: ${chf(netAmount)}.`,
        `Total Vermögen minus die Schulden (${chf(-sum(debts))}): ${chf(netAmount)}.`,
        `Totale della sostanza meno i debiti (${chf(-sum(debts))}): ${chf(netAmount)}.`,
      ),
    );
  const taxableWealthAmount = francs(netAmount + sum(allowances));
  const taxableWealth = new Trace()
    .src(`${LAW} § 53 (p. 25)`, familySituation.source)
    .from(netWealth, ...allowances)
    .line(
      taxableWealthAmount,
      {
        ...t('Taxable wealth', 'Fortune imposable', 'Steuerbares Vermögen', 'Sostanza imponibile'),
        de: 'Steuerbares Vermögen',
      },
      t(
        `${chf(netAmount)} less the tax-free amounts (${chf(-sum(allowances))}), in whole francs, never below zero: ${chf(taxableWealthAmount)}.`,
        `${chf(netAmount)} moins les montants exonérés (${chf(-sum(allowances))}), en francs entiers, jamais négatif${NB}: ${chf(taxableWealthAmount)}.`,
        `${chf(netAmount)} minus die steuerfreien Beträge (${chf(-sum(allowances))}), in ganzen Franken, nie unter null: ${chf(taxableWealthAmount)}.`,
        `${chf(netAmount)} meno gli importi esenti (${chf(-sum(allowances))}), in franchi interi, mai sotto zero: ${chf(taxableWealthAmount)}.`,
      ),
    );
  const trWt = new Trace().from(taxableWealth);
  const w = trWt.p(P.wealth);
  const wt = wealthTariffTax(w, taxableWealthAmount);
  // For part of a year, the tax of the days (§ 55 Abs. 4).
  const wealthSimple = run ? forDaysTax(wt.tax, 1, run.py, 5, 'near') : wt.tax;
  if (run) trWt.src(TG_PART_YEAR.sources.wealth);
  const days = run ? daysText(run.py) : t('', '', '', '');
  const simpleWealth = trWt.line(
    wealthSimple,
    {
      ...t(
        'Simple tax on wealth (einfache Steuer)',
        'Impôt simple sur la fortune (einfache Steuer)',
        'Einfache Steuer auf dem Vermögen',
        'Imposta semplice sulla sostanza (einfache Steuer)',
      ),
      de: 'Einfache Steuer vom Vermögen',
    },
    wt.tax === 0
      ? t(
          `Taxable wealth under CHF ${thousands(w.step)}: no wealth tax.`,
          `Fortune imposable inférieure à CHF ${thousands(w.step)}${NB}: pas d’impôt sur la fortune.`,
          `Steuerbares Vermögen unter CHF ${thousands(w.step)}: keine Vermögenssteuer.`,
          `Sostanza imponibile inferiore a CHF ${thousands(w.step)}: nessuna imposta sulla sostanza.`,
        )
      : t(
          `${chf(wt.base)} (the francs under CHF ${thousands(w.step)} dropped) x ${w.rate / 10} per mille${days.en}: ${chf(wealthSimple)}.`,
          `${chf(wt.base)} (les francs sous CHF ${thousands(w.step)} abandonnés) x ${String(w.rate / 10).replace('.', ',')} pour mille${days.fr}${NB}: ${chf(wealthSimple)}.`,
          `${chf(wt.base)} (die Franken unter CHF ${thousands(w.step)} fallen weg) x ${w.rate / 10} Promille${days.de}: ${chf(wealthSimple)}.`,
          `${chf(wt.base)} (i franchi sotto CHF ${thousands(w.step)} tralasciati) x ${String(w.rate / 10).replace('.', ',')} per mille${days.it}: ${chf(wealthSimple)}.`,
        ),
  );

  // The cantonal and communal taxes: the einfache Steuer times each multiplier, unless it is too
  // small to be collected (StV § 48).
  const simple = simpleIncome.amount + simpleWealth.amount;
  const tooSmall = simple < leastCollected.value.simpleTax;
  const taxSources = [multipliedTax.source, ...(tooSmall ? [leastCollected.source] : [])];
  const least = chf(leastCollected.value.simpleTax);
  const NOT_COLLECTED = t(
    `The simple tax of the year, ${chf(simple)}, is under ${least}: the tax isn’t collected.`,
    `L’impôt simple de l’année, ${chf(simple)}, est inférieur à ${least}${NB}: l’impôt n’est pas perçu.`,
    `Die einfache Steuer des Jahres, ${chf(simple)}, liegt unter ${least}: Die Steuer wird nicht bezogen.`,
    `L’imposta semplice dell’anno, ${chf(simple)}, è inferiore a ${least}: l’imposta non è riscossa.`,
  );
  const cantonal = (base: Line, what: Text) => {
    const tr = new Trace().from(base).src(...taxSources);
    const m = tr.p(P.multiplier);
    const amount = tooSmall ? 0 : percentOf(base.amount, m);
    return tr.line(
      amount,
      {
        ...t(
          `Cantonal tax on ${what.en} (Staatssteuer, ${pc(m, 'en')})`,
          `Impôt cantonal sur ${what.fr} (Staatssteuer, ${pc(m, 'fr')})`,
          `Staatssteuer auf ${what.de} (${pc(m, 'de')})`,
          `Imposta cantonale ${what.it} (Staatssteuer, ${pc(m, 'it')})`,
        ),
        de: `Staatssteuer (${pc(m, 'en')})`,
      },
      tooSmall && base.amount
        ? NOT_COLLECTED
        : t(
            `${chf(base.amount)} x ${pc(m, 'en')} (the cantonal multiplier, Steuerfuss), to 5 centimes: ${chf(amount)}.`,
            `${chf(base.amount)} x ${pc(m, 'fr')} (le coefficient cantonal, Steuerfuss), à 5 centimes près${NB}: ${chf(amount)}.`,
            `${chf(base.amount)} x ${pc(m, 'de')} (der kantonale Steuerfuss), auf 5 Rappen: ${chf(amount)}.`,
            `${chf(base.amount)} x ${pc(m, 'it')} (il moltiplicatore cantonale, Steuerfuss), a 5 centesimi: ${chf(amount)}.`,
          ),
    );
  };
  const communal = (base: Line, what: Text) => {
    const amount = tooSmall ? 0 : percentOf(base.amount, C.rate);
    return new Trace()
      .from(base)
      .src(P.communes.source, communeAtYearEnd.source, ...taxSources)
      .line(
        amount,
        {
          ...t(
            `Communal tax on ${what.en}, ${C.name} (Gemeindesteuer, ${pc(C.rate, 'en')})`,
            `Impôt communal sur ${what.fr}, ${C.name} (Gemeindesteuer, ${pc(C.rate, 'fr')})`,
            `Gemeindesteuer auf ${what.de}, ${C.name} (${pc(C.rate, 'de')})`,
            `Imposta comunale ${what.it}, ${C.name} (Gemeindesteuer, ${pc(C.rate, 'it')})`,
          ),
          de: `Gemeindesteuer ${C.name} (${pc(C.rate, 'en')})`,
        },
        tooSmall && base.amount
          ? NOT_COLLECTED
          : t(
              `${chf(base.amount)} x ${pc(C.rate, 'en')} (the multiplier, Steuerfuss, of the commune with its schools), to 5 centimes: ${chf(amount)}.`,
              `${chf(base.amount)} x ${pc(C.rate, 'fr')} (le coefficient, Steuerfuss, de la commune avec ses écoles), à 5 centimes près${NB}: ${chf(amount)}.`,
              `${chf(base.amount)} x ${pc(C.rate, 'de')} (der Steuerfuss der Gemeinde mit ihren Schulen), auf 5 Rappen: ${chf(amount)}.`,
              `${chf(base.amount)} x ${pc(C.rate, 'it')} (il moltiplicatore, Steuerfuss, del comune con le sue scuole), a 5 centesimi: ${chf(amount)}.`,
            ),
      );
  };
  const income = t('income', 'le revenu', 'Einkommen', 'reddito');
  const wealth = t('wealth', 'la fortune', 'Vermögen', 'sostanza');
  const cantonalIncome = cantonal(simpleIncome, income);
  const communalIncome = communal(simpleIncome, income);
  const cantonalWealth = cantonal(simpleWealth, wealth);
  const communalWealth = communal(simpleWealth, wealth);

  // Church tax, when asked for: each share's rate on the einfache Steuer on income and wealth.
  let church: Line | null = null;
  const shares = input.church ?? [];
  if (shares.length && !tooSmall) {
    const base = simple;
    const parts = shares.map((sh) => ({ sh, amount: percentOf(base, sh.rate, sh.share) }));
    const amount = parts.reduce((x, p) => x + p.amount, 0);
    const tr = new Trace().from(simpleIncome, simpleWealth).src(churchRule.source);
    tr.src(P.communes.source);
    const HALF = { en: 'half of ', fr: 'la moitié de ', de: 'die Hälfte von ', it: 'la metà di ' };
    const what = (lang: TextLang) =>
      parts
        .map(({ sh, amount: a }) => {
          const half = sh.share === 50 ? HALF[lang] : '';
          const colon = lang === 'fr' ? `${NB}:` : ':';
          return `${CHURCH_NAME[sh.confession][lang]}${colon} ${half}${chf(base)} x ${pc(sh.rate, lang)} = ${chf(a)}`;
        })
        .join(lang === 'fr' ? `${NB}; ` : '; ');
    church = tr.line(
      amount,
      {
        ...t(
          'Church tax (Kirchensteuer)',
          'Impôt ecclésiastique (Kirchensteuer)',
          'Kirchensteuer',
          'Imposta di culto (Kirchensteuer)',
        ),
        de: 'Kirchensteuer',
      },
      t(
        `The simple tax on income and wealth, ${chf(base)}, at the church’s rate, to 5 centimes. ${what('en')}.`,
        `L’impôt simple sur le revenu et la fortune, ${chf(base)}, au taux de l’Eglise, à 5 centimes près. ${what('fr')}.`,
        `Die einfache Steuer auf Einkommen und Vermögen, ${chf(base)}, zum Satz der Kirche, auf 5 Rappen. ${what('de')}.`,
        `L’imposta semplice sul reddito e sulla sostanza, ${chf(base)}, all’aliquota della Chiesa, a 5 centesimi. ${what('it')}.`,
      ),
    );
  }

  // The tax credit for minor children: never more than the tax, and the rest is lost (§ 188a).
  const beforeCredit =
    cantonalIncome.amount +
    communalIncome.amount +
    cantonalWealth.amount +
    communalWealth.amount +
    (church?.amount ?? 0);
  let childCredit: Line | null = null;
  const credit = input.childCredit;
  if (credit && credit.amount > 0) {
    const off = Math.min(credit.amount, beforeCredit);
    const less = off < credit.amount;
    childCredit = new Trace()
      .from(cantonalIncome, communalIncome, cantonalWealth, communalWealth, church ?? undefined)
      .src(creditRule.source, ...credit.sources)
      .line(
        off === 0 ? 0 : -off,
        {
          ...t(
            'Tax credit for minor children (Steuergutschrift)',
            'Crédit d’impôt pour enfants mineurs (Steuergutschrift)',
            'Steuergutschrift für minderjährige Kinder',
            'Credito d’imposta per figli minorenni (Steuergutschrift)',
          ),
        },
        less
          ? t(
              `${credit.how.en}; never more than the tax: ${chf(off)}.`,
              `${credit.how.fr}${NB}; jamais plus que l’impôt${NB}: ${chf(off)}.`,
              `${credit.how.de}; nie mehr als die Steuer: ${chf(off)}.`,
              `${credit.how.it}; mai più dell’imposta: ${chf(off)}.`,
            )
          : t(`${credit.how.en}.`, `${credit.how.fr}.`, `${credit.how.de}.`, `${credit.how.it}.`),
      );
  }

  const totalAmount =
    cantonalIncome.amount +
    communalIncome.amount +
    cantonalWealth.amount +
    communalWealth.amount +
    (church?.amount ?? 0) +
    (childCredit?.amount ?? 0);
  const churchText = church
    ? t(
        `; church ${chf(church.amount)}`,
        `${NB}; ecclésiastique ${chf(church.amount)}`,
        `; Kirche ${chf(church.amount)}`,
        `; culto ${chf(church.amount)}`,
      )
    : t('', '', '', '');
  const creditText = childCredit
    ? t(
        `; tax credit for minor children ${chf(childCredit.amount)}`,
        `${NB}; crédit d’impôt pour enfants mineurs ${chf(childCredit.amount)}`,
        `; Steuergutschrift für minderjährige Kinder ${chf(childCredit.amount)}`,
        `; credito d’imposta per figli minorenni ${chf(childCredit.amount)}`,
      )
    : t('', '', '', '');
  const total = new Trace()
    .from(
      cantonalIncome,
      communalIncome,
      cantonalWealth,
      communalWealth,
      church ?? undefined,
      childCredit ?? undefined,
    )
    .src(...taxSources)
    .line(
      totalAmount,
      church
        ? {
            ...t(
              'Cantonal, communal and church tax',
              'Impôts cantonal, communal et ecclésiastique',
              'Staats-, Gemeinde- und Kirchensteuer',
              'Imposte cantonale, comunale e di culto',
            ),
            de: 'Staats-, Gemeinde- und Kirchensteuer',
          }
        : {
            ...t(
              'Cantonal and communal tax',
              'Impôt cantonal et communal',
              'Staats- und Gemeindesteuer',
              'Imposta cantonale e comunale',
            ),
            de: 'Staats- und Gemeindesteuer',
          },
      t(
        `Income: cantonal ${chf(cantonalIncome.amount)} + communal ${chf(communalIncome.amount)}; wealth: cantonal ${chf(cantonalWealth.amount)} + communal ${chf(communalWealth.amount)}${churchText.en}${creditText.en}; total ${chf(totalAmount)}.`,
        `Revenu${NB}: cantonal ${chf(cantonalIncome.amount)} + communal ${chf(communalIncome.amount)}${NB}; fortune${NB}: cantonal ${chf(cantonalWealth.amount)} + communal ${chf(communalWealth.amount)}${churchText.fr}${creditText.fr}${NB}; total ${chf(totalAmount)}.`,
        `Einkommen: Kanton ${chf(cantonalIncome.amount)} + Gemeinde ${chf(communalIncome.amount)}; Vermögen: Kanton ${chf(cantonalWealth.amount)} + Gemeinde ${chf(communalWealth.amount)}${churchText.de}${creditText.de}; Total ${chf(totalAmount)}.`,
        `Reddito: cantonale ${chf(cantonalIncome.amount)} + comunale ${chf(communalIncome.amount)}; sostanza: cantonale ${chf(cantonalWealth.amount)} + comunale ${chf(communalWealth.amount)}${churchText.it}${creditText.it}; totale ${chf(totalAmount)}.`,
      ),
    );

  return {
    items,
    grossIncome,
    totalDeductions,
    netIncomeBase,
    medical: input.medical ?? null,
    netIncome,
    taxableIncome,
    splitting: input.splitting,
    rateIncome,
    wealth: { items: wealthItems, grossWealth, netWealth, taxableWealth },
    taxes: {
      simpleIncome,
      simpleWealth,
      cantonalIncome,
      communalIncome,
      cantonalWealth,
      communalWealth,
      church,
      churchShares: [...shares],
      childCredit,
      total,
    },
  };
}

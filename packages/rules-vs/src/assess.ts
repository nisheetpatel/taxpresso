// From the lines of the return to the taxes: the second half of the engine.
//
// Income (vs-2025-form-personnes-physiques p. 2 and 3): the total income (1600); less the deductions
// 1710 to 2220 (2300), the net income (2400); less the personal deductions 2510 to 2590, the net
// taxable income (2600); less what the tax office takes off itself for a modest income and for an AVS
// pensioner living alone (LF art. 32 al. 3 let. b and d), the income the scales take. Wealth (p. 4):
// the assets (3500) less the debts and the wealth deduction, the net taxable wealth (4100).
//
// Taxes. The canton (art. 32): its scale, less the tax cut (35 %, between a minimum and a maximum),
// less CHF 300 per child (art. 31a), and CHF 10 at least (art. 32 al. 6). The commune (art. 178): the
// communes' scale as the commune indexes it, times its coefficient, less the same cut, taken after
// the coefficient: the federal calculator's figures for the 122 communes show the order
// (test/estv-golden.test.ts). Wealth (art. 60, 179): one scale, the commune's coefficient on it. The
// commune's personal tax (art. 177). The church tax of the few communes that levy one, a share of
// the communal tax (LREE art. 14). The limit on the wealth tax (RS 642.300) is the
// tax office's to work out: no tax is computed where it could apply.
import {
  chf,
  daysText,
  decimals,
  forDaysTax,
  mulDiv,
  roundTo,
  text as t,
  Trace,
  yearRateLine,
  type PartYearRun,
} from '@taxpresso/rules-ch';
import { communeByBfs, type VsCommune } from './communes.js';
import { NOTE } from './explain.js';
import {
  CANTONAL_TAX,
  CHURCH_TAX,
  COMMUNAL_TAX,
  PERSONAL_TAX,
  TAX_CUT,
  WEALTH_LIMIT,
  WEALTH_TAX,
} from './law.js';
import { vsParamsFor, type VsTaxYear } from './params.js';
import { VS_PART_YEAR, vsPeriodParams } from './part-year.js';
import {
  ASSETS,
  DEBTS,
  DEDUCTIONS,
  GENERAL,
  INCOME,
  OFFICE,
  PERSONAL,
  rubric,
  WEALTH_SOCIAL,
  wealthRubric,
} from './rubrics.js';
import {
  incomeRate,
  incomeTax,
  incomeTaxExact,
  wealthRate,
  wealthTax,
  wholeHundreds,
  wholeThousands,
  type IndexedScale,
} from './tariff.js';
import type {
  CommuneRef,
  Item,
  ItemAmount,
  Line,
  TaxFamily,
  Text,
  VsIccResult,
  VsTaxResult,
} from './types.js';

export class VsInputError extends Error {}

/** A fact the household has not given, or a case Taxpresso leaves open: the result says which. */
export class VsUnsupported extends Error {
  constructor(readonly note: Text) {
    super(note.en);
  }
}

const NB = '\u00a0';
const FORM = 'vs-2025-form-personnes-physiques';

export interface VsAssessInput {
  taxYear: VsTaxYear;
  /** The commune of residence on 31 December, by its federal number. */
  commune: number;
  family: TaxFamily;
  /**
   * The church tax of a commune that levies one: 'full' for a member, or a couple who both are;
   * 'half' for a couple of whom one is.
   */
  church?: 'full' | 'half';
  /** Documents that say how the family was found. */
  familySources?: readonly string[];
  /** Annex 5 line by line, the parts of 1910 and 1920; absent: none. */
  professional?: readonly Item[];
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
  /** The net yield of the wealth, for the limit on the wealth tax (RS 642.300 art. 2 al. 5). */
  wealthYield: number;
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<VsTaxResult>;
}

/** An amount as printed, as an item with its line's label. */
function asItem(item: Item | ItemAmount, wealth: boolean): Item {
  if ('label' in item) return item;
  const r = wealth ? wealthRubric(item.code) : rubric(item.code);
  if (!r) throw new VsInputError(`Unknown ${wealth ? 'wealth ' : ''}line ${item.code}.`);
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
const of = <T extends { code: string }>(items: readonly T[], codes: ReadonlySet<string>) =>
  items.filter((i) => codes.has(i.code));

/** The subtotals of page 3, from the items so far (the later sections may still be empty). */
export function subtotals(items: readonly { code: string; amount: number }[]) {
  const gross = sum(of(items, INCOME));
  const deductions = sum(of(items, DEDUCTIONS));
  const net = gross + deductions;
  /** After the deductions of LF art. 22 to 29 but the illness costs: the base of their 2 %. */
  const beforeMedical = net + sum(of(items, GENERAL));
  const netTaxable = net + sum(of(items, PERSONAL));
  return { gross, deductions, net, beforeMedical, netTaxable };
}

function only(items: readonly Item[], groups: readonly ReadonlySet<string>[], what: string) {
  const unknown = items.filter((i) => !groups.some((g) => g.has(i.code)));
  if (unknown.length) {
    throw new VsInputError(`Not ${what}: ${unknown.map((i) => i.code).join(', ')}.`);
  }
}

/** The commune of a year, or an input error. */
export function communeOf(taxYear: VsTaxYear, bfs: number): VsCommune {
  const c = communeByBfs(taxYear, bfs);
  if (!c) throw new VsInputError(`Unknown Valais commune for ${taxYear}: ${bfs}.`);
  return c;
}

export function communeRef(taxYear: VsTaxYear, bfs: number): CommuneRef {
  const { name, coefficient, index } = communeOf(taxYear, bfs);
  return { bfs, name, rate: coefficient * 100, index };
}

/** A tax cut (abattement) on a tax: a share of it, between a minimum and a maximum, never more than it. */
export function taxCut(
  tax: number,
  cut: TaxFamily['cut'],
  p: { shareBp: number; min: number; max: number },
): number {
  if (cut === 'none') return 0;
  const half = cut === 'half' ? 2 : 1;
  const share = roundTo(tax * p.shareBp, 10_000 * half, 5);
  return Math.min(tax, Math.max(p.min / half, Math.min(p.max / half, share)));
}

/** Hundredths of a coefficient as printed: 110 -> 1.1. */
const coefficientText = (c: number) => String(c / 100);

export function assess(input: VsAssessInput): VsIccResult {
  const y = input.taxYear;
  const run = input.run;
  const P = run ? vsPeriodParams(vsParamsFor(y), run.py) : vsParamsFor(y);
  const A = P.amounts;
  const C = communeOf(y, input.commune);
  const items = input.incomeItems.map((i) => asItem(i, false));
  const wealthItems = input.wealthItems.map((i) => asItem(i, true));
  only(items, [INCOME, DEDUCTIONS, PERSONAL, OFFICE], 'an income line');
  only(wealthItems, [ASSETS, DEBTS, WEALTH_SOCIAL], 'a wealth line');
  const s = subtotals(items);

  const sub = (
    lines: readonly Line[],
    amount: number,
    source: string,
    label: Text,
    how: Text,
  ): Line =>
    new Trace()
      .src(source)
      .from(...lines)
      .line(amount, label, how);
  const less = (from: number, what: Text, off: number, to: number, floor = false): Text =>
    t(
      `${chf(from)} less ${what.en} ${chf(off)}${floor ? ', never below zero' : ''}: ${chf(to)}.`,
      `${chf(from)} moins ${what.fr} ${chf(off)}${floor ? ', jamais négatif' : ''}${NB}: ${chf(to)}.`,
      `${chf(from)} abzüglich ${what.de} ${chf(off)}${floor ? ', nie unter null' : ''}: ${chf(to)}.`,
      `${chf(from)} meno ${what.it} ${chf(off)}${floor ? ', mai sotto zero' : ''}: ${chf(to)}.`,
    );

  const incomeLines = of(items, INCOME);
  const grossIncome = sub(
    incomeLines,
    s.gross,
    `${FORM} p. 2 (code 1600)`,
    t(
      'Total income (total des revenus, 1600)',
      'Total des revenus (1600)',
      'Total der Einkünfte (total des revenus, 1600)',
      'Totale dei redditi (total des revenus, 1600)',
    ),
    t(
      `The income lines added up (${incomeLines.length}): ${chf(s.gross)}.`,
      `Lignes de revenu additionnées (${incomeLines.length})${NB}: ${chf(s.gross)}.`,
      `Die Einkommenszeilen zusammengezählt (${incomeLines.length}): ${chf(s.gross)}.`,
      `Le righe di reddito sommate (${incomeLines.length}): ${chf(s.gross)}.`,
    ),
  );
  const totalDeductions = sub(
    of(items, DEDUCTIONS),
    s.deductions,
    `${FORM} p. 3 (code 2300)`,
    t(
      'Total deductions (total des déductions, 2300)',
      'Total des déductions (2300)',
      'Total der Abzüge (total des déductions, 2300)',
      'Totale delle deduzioni (total des déductions, 2300)',
    ),
    t(
      `The deductions 1710 to 2220 added up: ${chf(s.deductions)}.`,
      `Déductions 1710 à 2220 additionnées${NB}: ${chf(s.deductions)}.`,
      `Die Abzüge 1710 bis 2220 zusammengezählt: ${chf(s.deductions)}.`,
      `Le deduzioni da 1710 a 2220 sommate: ${chf(s.deductions)}.`,
    ),
  );
  const netIncome = sub(
    [grossIncome, totalDeductions],
    s.net,
    `${FORM} p. 3 (code 2400)`,
    t(
      'Net income (revenu net, 2400)',
      'Revenu net (2400)',
      'Nettoeinkommen (revenu net, 2400)',
      'Reddito netto (revenu net, 2400)',
    ),
    less(
      s.gross,
      t('the deductions', 'les déductions', 'die Abzüge', 'le deduzioni'),
      -s.deductions,
      s.net,
    ),
  );
  const personal = of(items, PERSONAL);
  const netTaxableAmount = Math.max(0, s.netTaxable);
  const netTaxableIncome = sub(
    [netIncome, ...personal],
    netTaxableAmount,
    `${FORM} p. 3 (code 2600)`,
    t(
      'Net taxable income (revenu net imposable, 2600)',
      'Revenu net imposable (2600)',
      'Steuerbares Nettoeinkommen (revenu net imposable, 2600)',
      'Reddito netto imponibile (revenu net imposable, 2600)',
    ),
    less(
      s.net,
      t(
        'the personal deductions (2510 to 2590)',
        'les déductions personnelles (2510 à 2590)',
        'die persönlichen Abzüge (2510 bis 2590)',
        'le deduzioni personali (da 2510 a 2590)',
      ),
      -sum(personal),
      netTaxableAmount,
      true,
    ),
  );
  const office = of(items, OFFICE);
  const taxable = Math.max(0, netTaxableAmount + sum(office));
  const taxableIncome = sub(
    [netTaxableIncome, ...office],
    taxable,
    `${FORM} p. 3 (code 2600); vs-2026-law-loi-fiscale art. 32 al. 3 (p. 30)`,
    t(
      'Taxable income (revenu imposable)',
      'Revenu imposable',
      'Steuerbares Einkommen (revenu imposable)',
      'Reddito imponibile (revenu imposable)',
    ),
    office.length
      ? less(
          netTaxableAmount,
          t(
            'what the tax office takes off itself',
            'ce que l’autorité fiscale déduit elle-même',
            'was die Steuerverwaltung selbst abzieht',
            'ciò che l’autorità fiscale deduce da sé',
          ),
          -sum(office),
          taxable,
          true,
        )
      : t(
          `The net taxable income: ${chf(taxable)}.`,
          `Le revenu net imposable${NB}: ${chf(taxable)}.`,
          `Das steuerbare Nettoeinkommen: ${chf(taxable)}.`,
          `Il reddito netto imponibile: ${chf(taxable)}.`,
        ),
  );

  // Wealth.
  const assets = of(wealthItems, ASSETS);
  const off = wealthItems.filter((i) => !ASSETS.has(i.code));
  const grossAmount = sum(assets);
  const grossWealth = sub(
    assets,
    grossAmount,
    `${FORM} p. 4 (code 3500)`,
    t(
      'Total assets (total des actifs, 3500)',
      'Total des actifs (3500)',
      'Total der Aktiven (total des actifs, 3500)',
      'Totale degli attivi (total des actifs, 3500)',
    ),
    t(
      `The assets added up (${assets.length}): ${chf(grossAmount)}.`,
      `Actifs additionnés (${assets.length})${NB}: ${chf(grossAmount)}.`,
      `Die Aktiven zusammengezählt (${assets.length}): ${chf(grossAmount)}.`,
      `Gli attivi sommati (${assets.length}): ${chf(grossAmount)}.`,
    ),
  );
  const wealthAmount = Math.max(0, grossAmount + sum(off));
  const taxableWealth = sub(
    [grossWealth, ...off],
    wealthAmount,
    `${FORM} p. 4 (code 4100)`,
    t(
      'Net taxable wealth (fortune nette imposable, 4100)',
      'Fortune nette imposable (4100)',
      'Steuerbares Nettovermögen (fortune nette imposable, 4100)',
      'Sostanza netta imponibile (fortune nette imposable, 4100)',
    ),
    less(
      grossAmount,
      t(
        'the debts and the wealth deduction (4000)',
        'les dettes et la déduction forfaitaire (4000)',
        'die Schulden und den Pauschalabzug (4000)',
        'i debiti e la deduzione forfettaria (4000)',
      ),
      -sum(off),
      wealthAmount,
      true,
    ),
  );

  // Income: the canton's scale, then the commune's with its own indexation and its coefficient.
  const base = (scale: IndexedScale, label: Text, name: Text, sources: readonly string[]): Line => {
    if (run) {
      return yearRateLine({
        base: taxableIncome,
        year: run.year.icc!.taxableIncome,
        unit: 10_000,
        tariff: (c) => incomeTaxExact(scale, c),
        tariffName: name,
        step: 5,
        round: 'near',
        label,
        sources: [...sources, VS_PART_YEAR.sources.income],
      });
    }
    const chfs = wholeHundreds(taxable);
    const tax = incomeTax(scale, taxable);
    // The rate as the law's table prints it, 107500 -> 10.75.
    const rate = String(incomeRate(scale, chfs) / 10_000);
    return new Trace()
      .from(taxableIncome)
      .src(...sources)
      .line(
        tax,
        label,
        t(
          `${chf(chfs * 100)} (in whole CHF 100) at ${rate} % by the ${name.en}: ${chf(tax)}.`,
          `${chf(chfs * 100)} (par CHF 100 entiers) à ${decimals(rate, 'fr')}${NB}% selon le ${name.fr}${NB}: ${chf(tax)}.`,
          `${chf(chfs * 100)} (in ganzen CHF 100) zu ${rate} % nach dem ${name.de}: ${chf(tax)}.`,
          `${chf(chfs * 100)} (in CHF 100 interi) al ${decimals(rate, 'it')} % secondo la ${name.it}: ${chf(tax)}.`,
        ),
      );
  };
  const cantonScale = P.income.canton;
  const cantonalBase = base(
    cantonScale.value,
    t(
      'Canton’s income tax by its scale (barème cantonal)',
      'Impôt cantonal sur le revenu selon le barème',
      'Kantonale Einkommenssteuer nach Tarif (barème cantonal)',
      'Imposta cantonale sul reddito secondo la tariffa (barème cantonal)',
    ),
    t(
      `canton’s scale, indexed at ${cantonScale.value.index} %`,
      `barème cantonal, indexé à ${cantonScale.value.index}${NB}%`,
      `kantonalen Tarif, indexiert mit ${cantonScale.value.index} %`,
      `tariffa cantonale, indicizzata al ${cantonScale.value.index} %`,
    ),
    [cantonScale.source, CANTONAL_TAX.source],
  );
  const communeScale: IndexedScale = { ...P.income.communes.value, index: C.index };
  const communeByScale = base(
    communeScale,
    t(
      `Communal income tax by the scale, ${C.name}`,
      `Impôt communal sur le revenu selon le barème, ${C.name}`,
      `Kommunale Einkommenssteuer nach Tarif, ${C.name}`,
      `Imposta comunale sul reddito secondo la tariffa, ${C.name}`,
    ),
    t(
      `communes’ scale, indexed at ${C.index} % in ${C.name}`,
      `barème communal, indexé à ${C.index}${NB}% à ${C.name}`,
      `kommunalen Tarif, in ${C.name} indexiert mit ${C.index} %`,
      `tariffa comunale, a ${C.name} indicizzata al ${C.index} %`,
    ),
    [P.income.communes.source, P.communes.source, COMMUNAL_TAX.source],
  );
  const times = coefficientText(C.coefficient);
  const communalBaseAmount = mulDiv([communeByScale.amount, C.coefficient], [100], 5, 'near');
  const communalBase = new Trace()
    .from(communeByScale)
    .src(P.communes.source, COMMUNAL_TAX.source)
    .line(
      communalBaseAmount,
      t(
        `Communal income tax, ${C.name}, before the tax cut (coefficient ${times})`,
        `Impôt communal sur le revenu, ${C.name}, avant l’abattement (coefficient ${decimals(times, 'fr')})`,
        `Kommunale Einkommenssteuer, ${C.name}, vor der Steuerermässigung (coefficient ${times})`,
        `Imposta comunale sul reddito, ${C.name}, prima della riduzione (coefficient ${decimals(times, 'it')})`,
      ),
      t(
        `${chf(communeByScale.amount)} by the communes’ scale (indexed at ${C.index} %) x the coefficient ${times}: ${chf(communalBaseAmount)}.`,
        `${chf(communeByScale.amount)} selon le barème communal (indexé à ${C.index}${NB}%) x le coefficient ${decimals(times, 'fr')}${NB}: ${chf(communalBaseAmount)}.`,
        `${chf(communeByScale.amount)} nach dem kommunalen Tarif (indexiert mit ${C.index} %) x den Koeffizienten ${times}: ${chf(communalBaseAmount)}.`,
        `${chf(communeByScale.amount)} secondo la tariffa comunale (indicizzata al ${C.index} %) x il coefficiente ${decimals(times, 'it')}: ${chf(communalBaseAmount)}.`,
      ),
    );

  // The tax cut, and the canton's CHF 300 per child.
  const { cut, childUnits } = input.family;
  const afterCut = (from: Line, label: Text, children: boolean, floor: number): Line => {
    const tr = new Trace().from(from).src(...(input.familySources ?? []));
    const reduction = taxCut(from.amount, cut, A.taxCut.value);
    if (cut !== 'none') {
      tr.p(A.taxCut);
      tr.src(TAX_CUT.source);
    }
    const perChild = children && childUnits > 0 ? tr.p(A.childRebate) * childUnits : 0;
    if (floor) tr.p(A.minimumTax);
    const amount = Math.max(floor, from.amount - reduction - Math.round(perChild));
    const share = cut === 'half' ? '17.5' : '35';
    const parts = [
      ...(reduction
        ? [
            t(
              `the tax cut (abattement) of ${share} %, ${chf(reduction)}`,
              `l’abattement de ${decimals(share, 'fr')}${NB}%, ${chf(reduction)}`,
              `die Steuerermässigung (abattement) von ${share} %, ${chf(reduction)}`,
              `la riduzione (abattement) del ${decimals(share, 'it')} %, ${chf(reduction)}`,
            ),
          ]
        : []),
      ...(perChild
        ? [
            t(
              `${chf(perChild)} for the children`,
              `${chf(perChild)} pour les enfants`,
              `${chf(perChild)} für die Kinder`,
              `${chf(perChild)} per i figli`,
            ),
          ]
        : []),
    ];
    const joined = (l: keyof Text, and: string) => parts.map((p) => p[l]).join(` ${and} `);
    return tr.line(
      amount,
      label,
      t(
        `${chf(from.amount)}${parts.length ? ` less ${joined('en', 'and')}` : ''}${floor ? `, at least ${chf(floor)}` : ''}: ${chf(amount)}.`,
        `${chf(from.amount)}${parts.length ? ` moins ${joined('fr', 'et')}` : ''}${floor ? `, au moins ${chf(floor)}` : ''}${NB}: ${chf(amount)}.`,
        `${chf(from.amount)}${parts.length ? ` abzüglich ${joined('de', 'und')}` : ''}${floor ? `, mindestens ${chf(floor)}` : ''}: ${chf(amount)}.`,
        `${chf(from.amount)}${parts.length ? ` meno ${joined('it', 'e')}` : ''}${floor ? `, almeno ${chf(floor)}` : ''}: ${chf(amount)}.`,
      ),
    );
  };
  const cantonalIncome = afterCut(
    cantonalBase,
    t(
      'Canton’s income tax (impôt cantonal sur le revenu)',
      'Impôt cantonal sur le revenu',
      'Kantonale Einkommenssteuer (impôt cantonal sur le revenu)',
      'Imposta cantonale sul reddito (impôt cantonal sur le revenu)',
    ),
    true,
    A.minimumTax.value,
  );
  const communalIncome = afterCut(
    communalBase,
    t(
      `Communal income tax, ${C.name} (impôt communal sur le revenu)`,
      `Impôt communal sur le revenu, ${C.name}`,
      `Kommunale Einkommenssteuer, ${C.name} (impôt communal sur le revenu)`,
      `Imposta comunale sul reddito, ${C.name} (impôt communal sur le revenu)`,
    ),
    false,
    0,
  );

  // Wealth: the rate of the class on the whole of it, the commune's coefficient on the same tax.
  const yearWealthTax = wealthTax(P.wealth.value, wealthAmount);
  const inWealth = run ? forDaysTax(yearWealthTax, 1, run.py, 5, 'near') : yearWealthTax;
  const days = run ? daysText(run.py) : t('', '', '', '');
  const wealthTrace = () => {
    const tr = new Trace().from(taxableWealth).src(P.wealth.source, WEALTH_TAX.source);
    return run ? tr.src(VS_PART_YEAR.sources.wealth) : tr;
  };
  const perMille = String(wealthRate(P.wealth.value, wealthAmount) / 100);
  const onWealth = chf(wholeThousands(wealthAmount));
  const cantonalWealth = wealthTrace().line(
    inWealth,
    t(
      'Canton’s wealth tax (impôt cantonal sur la fortune)',
      'Impôt cantonal sur la fortune',
      'Kantonale Vermögenssteuer (impôt cantonal sur la fortune)',
      'Imposta cantonale sulla sostanza (impôt cantonal sur la fortune)',
    ),
    t(
      `${onWealth} (in whole CHF 1,000) at ${perMille} ‰${days.en}: ${chf(inWealth)}.`,
      `${onWealth} (par CHF 1’000 entiers) à ${decimals(perMille, 'fr')}${NB}‰${days.fr}${NB}: ${chf(inWealth)}.`,
      `${onWealth} (in ganzen CHF 1’000) zu ${perMille} ‰${days.de}: ${chf(inWealth)}.`,
      `${onWealth} (in CHF 1’000 interi) al ${decimals(perMille, 'it')} ‰${days.it}: ${chf(inWealth)}.`,
    ),
  );
  const communalWealthAmount = mulDiv([inWealth, C.coefficient], [100], 5, 'near');
  const communalWealth = wealthTrace()
    .from(cantonalWealth)
    .src(P.communes.source)
    .line(
      communalWealthAmount,
      t(
        `Communal wealth tax, ${C.name} (impôt communal sur la fortune)`,
        `Impôt communal sur la fortune, ${C.name}`,
        `Kommunale Vermögenssteuer, ${C.name} (impôt communal sur la fortune)`,
        `Imposta comunale sulla sostanza, ${C.name} (impôt communal sur la fortune)`,
      ),
      t(
        `The same tax ${chf(inWealth)} x the coefficient ${times}: ${chf(communalWealthAmount)}.`,
        `Le même impôt ${chf(inWealth)} x le coefficient ${decimals(times, 'fr')}${NB}: ${chf(communalWealthAmount)}.`,
        `Dieselbe Steuer ${chf(inWealth)} x den Koeffizienten ${times}: ${chf(communalWealthAmount)}.`,
        `La stessa imposta ${chf(inWealth)} x il coefficiente ${decimals(times, 'it')}: ${chf(communalWealthAmount)}.`,
      ),
    );

  // The church tax, where the commune levies one: a share of its tax on income and on wealth.
  const churchTax = (from: Line, label: Text): Line | undefined => {
    const rate = C.catholic;
    if (!rate || !input.church) return undefined;
    const half = input.church === 'half' ? 2 : 1;
    const amount = mulDiv([from.amount, rate], [10_000, half], 5, 'near');
    const percent = String(rate / 100);
    return new Trace()
      .from(from)
      .src(P.communes.source, CHURCH_TAX.source)
      .line(
        amount,
        label,
        t(
          `${percent} % of the communal tax ${chf(from.amount)}${half === 2 ? ', half of it as one of you is a member' : ''}: ${chf(amount)}.`,
          `${decimals(percent, 'fr')}${NB}% de l’impôt communal ${chf(from.amount)}${half === 2 ? ', dont la moitié car l’un de vous est membre' : ''}${NB}: ${chf(amount)}.`,
          `${percent} % der Gemeindesteuer ${chf(from.amount)}${half === 2 ? ', davon die Hälfte, da eine Person von euch Mitglied ist' : ''}: ${chf(amount)}.`,
          `${decimals(percent, 'it')} % dell’imposta comunale ${chf(from.amount)}${half === 2 ? ', la metà perché uno di voi è membro' : ''}: ${chf(amount)}.`,
        ),
      );
  };
  const churchIncome = churchTax(
    communalIncome,
    t(
      'Church tax on income (impôt de culte)',
      'Impôt de culte sur le revenu',
      'Kirchensteuer auf dem Einkommen (impôt de culte)',
      'Imposta di culto sul reddito (impôt de culte)',
    ),
  );
  const churchWealth = churchTax(
    communalWealth,
    t(
      'Church tax on wealth (impôt de culte)',
      'Impôt de culte sur la fortune',
      'Kirchensteuer auf dem Vermögen (impôt de culte)',
      'Imposta di culto sulla sostanza (impôt de culte)',
    ),
  );

  // Where the limit on the wealth tax could apply, no tax is computed. The part of the income tax
  // that falls on the yield of the wealth is at most that yield and at most the whole income tax.
  const limit = WEALTH_LIMIT.value;
  const yields = Math.max(0, input.wealthYield);
  const onWealthTaxes = inWealth + communalWealthAmount;
  const concerned = onWealthTaxes + Math.min(cantonalIncome.amount + communalIncome.amount, yields);
  if (
    onWealthTaxes > 0 &&
    concerned * 10_000 > netTaxableAmount * limit.shareBp &&
    concerned * 10_000 - yields * limit.yieldBp - limit.franchise * 10_000 > 0
  ) {
    throw new VsUnsupported(NOTE.wealthLimit);
  }

  // The personal tax: one for the household, none without income and wealth.
  const trPersonal = new Trace().src(PERSONAL_TAX.source);
  const none = s.gross <= 0 && grossAmount <= 0;
  const personalAmount = none ? 0 : trPersonal.p(A.personalTax);
  const personalTax = trPersonal.line(
    personalAmount,
    t(
      'Personal tax (impôt personnel)',
      'Impôt personnel',
      'Personalsteuer (impôt personnel)',
      'Imposta personale (impôt personnel)',
    ),
    none
      ? t(
          'Without income or wealth, none.',
          'Sans revenu ni fortune, aucun.',
          'Ohne Einkommen und Vermögen keine.',
          'Senza reddito né sostanza, nessuna.',
        )
      : t(
          `The commune’s, once for a married couple${days.en}: ${chf(personalAmount)}.`,
          `Celui de la commune, une fois par couple marié${days.fr}${NB}: ${chf(personalAmount)}.`,
          `Die der Gemeinde, einmal für ein Ehepaar${days.de}: ${chf(personalAmount)}.`,
          `Quella del comune, una volta per coppia sposata${days.it}: ${chf(personalAmount)}.`,
        ),
  );

  const inCanton = cantonalIncome.amount + cantonalWealth.amount;
  const inCommune = communalIncome.amount + communalWealth.amount;
  const church = (churchIncome?.amount ?? 0) + (churchWealth?.amount ?? 0);
  const totalAmount = inCanton + inCommune + church + personalAmount;
  const total = new Trace()
    .from(
      cantonalIncome,
      cantonalWealth,
      communalIncome,
      communalWealth,
      churchIncome,
      churchWealth,
      personalTax,
    )
    .line(
      totalAmount,
      t(
        'Cantonal and communal tax (impôts cantonal et communal)',
        'Impôts cantonal et communal',
        'Kantons- und Gemeindesteuer (impôts cantonal et communal)',
        'Imposta cantonale e comunale (impôts cantonal et communal)',
      ),
      t(
        `Canton ${chf(inCanton)} + commune ${chf(inCommune)}${church ? ` + church tax ${chf(church)}` : ''} + personal tax ${chf(personalAmount)}: ${chf(totalAmount)}.`,
        `Canton ${chf(inCanton)} + commune ${chf(inCommune)}${church ? ` + impôt de culte ${chf(church)}` : ''} + impôt personnel ${chf(personalAmount)}${NB}: ${chf(totalAmount)}.`,
        `Kanton ${chf(inCanton)} + Gemeinde ${chf(inCommune)}${church ? ` + Kirchensteuer ${chf(church)}` : ''} + Personalsteuer ${chf(personalAmount)}: ${chf(totalAmount)}.`,
        `Cantone ${chf(inCanton)} + comune ${chf(inCommune)}${church ? ` + imposta di culto ${chf(church)}` : ''} + imposta personale ${chf(personalAmount)}: ${chf(totalAmount)}.`,
      ),
    );

  return {
    items,
    grossIncome,
    totalDeductions,
    netIncome,
    netTaxableIncome,
    taxableIncome,
    professional: [...(input.professional ?? [])],
    wealth: { items: wealthItems, grossWealth, taxableWealth },
    taxes: {
      cantonalBase,
      cantonalIncome,
      communalBase,
      communalIncome,
      cantonalWealth,
      communalWealth,
      ...(churchIncome ? { churchIncome } : {}),
      ...(churchWealth ? { churchWealth } : {}),
      personal: personalTax,
      total,
    },
  };
}

// From the lines of the return to the taxes: the second half of the engine, checked on its own
// against the federal calculator (test/estv-golden.test.ts).
//
// Income: the income of §§ 21 to 32 less the costs and deductions of §§ 33 to 41 is the
// Reineinkommen; less the Sozialabzüge (§ 43), the steuerbares Einkommen. Wealth: the assets (§§ 60
// to 69) less the debts (§ 70) are the Reinvermögen; less the deductions of § 71, the steuerbares
// Vermögen.
//
// Taxes (§ 5, § 44, § 72, § 253): the tariffs give the whole State tax (ganze Steuer) on income, at
// the rate of the income divided by 1.9 for couples and parents, and on wealth; the canton, the
// commune and the church each levy their Steuerfuss in percent of it. A family of several confessions
// shares its church tax (§ 249, ./church.ts). On top, the personal tax of every adult (§ 73).
import {
  chf,
  Trace,
  type Cited,
  daysText,
  forDaysTax,
  yearRateLine,
  type PartYearRun,
  text as t,
} from '@taxpresso/rules-ch';
import { churchShares } from './church.js';
import {
  communeByRef,
  percentOf,
  type Church,
  type Confession,
  type SoCommune,
} from './communes.js';
import { CHURCH_RULE, DIVISOR_RULE, MULTIPLIERS, PERSONAL_RULE, TAX_ROUNDING } from './law.js';
import { soParamsFor, type SoTaxYear } from './params.js';
import { SO_PART_YEAR } from './part-year.js';
import { ASSETS, DEBTS, DEDUCTIONS, INCOME, rubric, SOCIAL, WEALTH_FREE } from './rubrics.js';
import { round5 } from './rules.js';
import {
  incomeRate,
  incomeSimpleTax,
  RATE_DECIMALS,
  wealthSimpleTax,
  type Divisor,
} from './tariff.js';
import type {
  CommuneRef,
  Item,
  ItemAmount,
  Line,
  SoIccResult,
  SoTaxResult,
  Text,
} from './types.js';

export class SoInputError extends Error {}

const NB = '\u00a0';
const LAW = 'so-2026-law-steuergesetz';
const NET = `${LAW} § 43 Abs. 1 (p. 23: vom Reineinkommen)`;

export interface SoAssessInput {
  taxYear: SoTaxYear;
  /** The commune of residence on 31 December: its federal number, or the commune itself. */
  commune: number | SoCommune;
  /** 19: the rate of the income divided by 1.9 (§ 44 Abs. 2). */
  divisor: Divisor;
  /** The documents that say which divisor applies, when the household needs them. */
  divisorSources?: readonly string[];
  /** The adults on the return: the personal tax is due for each. */
  adults: number;
  /**
   * The church tax, once every adult said their confession: theirs, and those of the children under
   * 16 that count with them. Undefined: not asked.
   */
  church?: { adults: readonly Confession[]; children: readonly Confession[] };
  /** The period of a part year: its income at the year's rate, its wealth tax for the days. */
  run?: PartYearRun<SoTaxResult>;
  incomeItems: readonly (Item | ItemAmount)[];
  wealthItems: readonly (Item | ItemAmount)[];
}

/** An amount as printed, as an item with its line's label. */
export function asItem(item: Item | ItemAmount): Item {
  if ('label' in item) return item;
  const r = rubric(item.code);
  if (!r) throw new SoInputError(`Unknown line ${item.code} on the Solothurn return.`);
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
    throw new SoInputError(`Not ${what}: ${unknown.map((i) => i.code).join(', ')}.`);
  }
}

export interface IncomeTotals {
  grossIncome: Line;
  totalDeductions: Line;
  netIncome: Line;
  socialDeductions: Line;
  taxableIncome: Line;
}

/** The totals of the return's income part, in the law's order, from the items. */
export function incomeTotals(items: readonly Item[]): IncomeTotals {
  only(items, [INCOME, DEDUCTIONS, SOCIAL], 'an income line');
  const of = (g: Set<string>) => items.filter((i) => g.has(i.code));
  const income = of(INCOME);
  const deductions = of(DEDUCTIONS);
  const social = of(SOCIAL);
  const gross = sum(income);
  const ded = sum(deductions);
  const net = gross + ded;
  const soc = sum(social);
  const taxable = Math.max(0, net + soc);
  const grossIncome = new Trace()
    .src(`${LAW} § 21 (p. 9)`)
    .from(...income)
    .line(
      gross,
      t(
        'Total income (Total der Einkünfte)',
        'Total des revenus (Total der Einkünfte)',
        'Total der Einkünfte',
        'Totale dei redditi (Total der Einkünfte)',
      ),
      t(
        `The income lines added up: ${chf(gross)}.`,
        `Les lignes de revenu additionnées${NB}: ${chf(gross)}.`,
        `Die Einkommenszeilen zusammengezählt: ${chf(gross)}.`,
        `Le righe di reddito sommate: ${chf(gross)}.`,
      ),
    );
  const totalDeductions = new Trace()
    .src(`${LAW} §§ 33 to 41 (p. 17 to 22)`)
    .from(...deductions)
    .line(
      ded,
      t(
        'Total deductions (Abzüge)',
        'Total des déductions (Abzüge)',
        'Total der Abzüge',
        'Totale delle deduzioni (Abzüge)',
      ),
      t(
        `The deduction lines added up: ${chf(-ded)}.`,
        `Les lignes de déduction additionnées${NB}: ${chf(-ded)}.`,
        `Die Abzugszeilen zusammengezählt: ${chf(-ded)}.`,
        `Le righe di deduzione sommate: ${chf(-ded)}.`,
      ),
    );
  const netIncome = new Trace()
    .src(NET)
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
        `Total income less the deductions: ${chf(net)}.`,
        `Total des revenus moins les déductions${NB}: ${chf(net)}.`,
        `Total der Einkünfte minus die Abzüge: ${chf(net)}.`,
        `Totale dei redditi meno le deduzioni: ${chf(net)}.`,
      ),
    );
  const socialDeductions = new Trace()
    .src(`${LAW} § 43 (p. 23 and 24)`)
    .from(...social)
    .line(
      soc,
      t(
        'Social deductions (Sozialabzüge)',
        'Déductions sociales (Sozialabzüge)',
        'Sozialabzüge',
        'Deduzioni sociali (Sozialabzüge)',
      ),
      t(
        `The social deductions added up: ${chf(-soc)}.`,
        `Les déductions sociales additionnées${NB}: ${chf(-soc)}.`,
        `Die Sozialabzüge zusammengezählt: ${chf(-soc)}.`,
        `Le deduzioni sociali sommate: ${chf(-soc)}.`,
      ),
    );
  const taxableIncome = new Trace()
    .src(NET)
    .from(netIncome, socialDeductions)
    .line(
      taxable,
      t(
        'Taxable income (steuerbares Einkommen)',
        'Revenu imposable (steuerbares Einkommen)',
        'Steuerbares Einkommen',
        'Reddito imponibile (steuerbares Einkommen)',
      ),
      t(
        `Net income less the social deductions, never below zero: ${chf(taxable)}.`,
        `Revenu net moins les déductions sociales, jamais négatif${NB}: ${chf(taxable)}.`,
        `Reineinkommen minus die Sozialabzüge, nie unter null: ${chf(taxable)}.`,
        `Reddito netto meno le deduzioni sociali, mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  return { grossIncome, totalDeductions, netIncome, socialDeductions, taxableIncome };
}

/** The wealth totals: the assets, then less the debts and the deductions of § 71, never below zero. */
export function wealthTotals(items: readonly Item[]): { grossWealth: Line; taxableWealth: Line } {
  only(items, [ASSETS, DEBTS, WEALTH_FREE], 'a wealth line');
  const assets = items.filter((i) => ASSETS.has(i.code));
  const less = items.filter((i) => !ASSETS.has(i.code));
  const gross = sum(assets);
  const taxable = Math.max(0, gross + sum(less));
  const grossWealth = new Trace()
    .src(`${LAW} § 60 (p. 31)`)
    .from(...assets)
    .line(
      gross,
      t(
        'Total assets (Aktiven)',
        'Total des actifs (Aktiven)',
        'Total der Aktiven',
        'Totale degli attivi (Aktiven)',
      ),
      t(
        `The assets added up: ${chf(gross)}.`,
        `Les éléments de fortune additionnés${NB}: ${chf(gross)}.`,
        `Die Vermögenszeilen zusammengezählt: ${chf(gross)}.`,
        `Gli elementi della sostanza sommati: ${chf(gross)}.`,
      ),
    );
  const taxableWealth = new Trace()
    .src(`${LAW} § 70 (p. 33), § 71 (p. 33 and 34)`)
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
        `The assets less the debts and the deductions (${chf(-sum(less))}), never below zero: ${chf(taxable)}.`,
        `Les actifs moins les dettes et les déductions (${chf(-sum(less))}), jamais négatif${NB}: ${chf(taxable)}.`,
        `Die Aktiven minus Schulden und Sozialabzüge (${chf(-sum(less))}), nie unter null: ${chf(taxable)}.`,
        `Gli attivi meno i debiti e le deduzioni (${chf(-sum(less))}), mai sotto zero: ${chf(taxable)}.`,
      ),
    );
  return { grossWealth, taxableWealth };
}

/** The commune of a year by its federal number, or an input error. */
export function communeOf(taxYear: SoTaxYear, ref: number | string): SoCommune {
  const c = communeByRef(taxYear, ref);
  if (!c) throw new SoInputError(`Unknown Solothurn commune for ${taxYear}: ${ref}.`);
  return c;
}

export const communeRef = (c: SoCommune): CommuneRef => ({
  bfs: c.bfs,
  name: c.name,
  rate: c.rateBp / 100,
});

export const CONFESSION: Record<Church, Text> = {
  reformed: t('Reformed', 'réformée', 'reformiert', 'riformata'),
  catholic: t('Roman Catholic', 'catholique romaine', 'römisch-katholisch', 'cattolica romana'),
  christ_catholic: t(
    'Christ Catholic',
    'catholique-chrétienne',
    'christkatholisch',
    'cattolica cristiana',
  ),
};

/** The Steuerfuss of the churches on the household's whole tax: `num` over `den`, in basis points. */
export function churchLevy(
  C: SoCommune,
  church: NonNullable<SoAssessInput['church']>,
): { shares: ReturnType<typeof churchShares>; num: number; den: number } {
  const shares = churchShares(church.adults, church.children);
  return {
    shares,
    num: shares.reduce((s, x) => s + C.church[x.church] * x.part, 0),
    den: shares[0]?.of ?? 1,
  };
}

export function assess(input: SoAssessInput): SoIccResult {
  const P = soParamsFor(input.taxYear);
  const C =
    typeof input.commune === 'number' ? communeOf(input.taxYear, input.commune) : input.commune;
  const items = input.incomeItems.map(asItem);
  const wealthItems = input.wealthItems.map(asItem);
  const totals = incomeTotals(items);
  const wealth = wealthTotals(wealthItems);
  const { divisor, run } = input;
  const divided = divisor === 19;
  const divisorSources = divided ? [DIVISOR_RULE.source, ...(input.divisorSources ?? [])] : [];

  // The whole State tax (ganze Steuer).
  const incomeLabel = t(
    'Whole State tax on income (ganze Staatssteuer, Einkommen)',
    'Impôt cantonal entier sur le revenu (ganze Staatssteuer, Einkommen)',
    'Ganze Staatssteuer auf dem Einkommen',
    'Imposta cantonale intera sul reddito (ganze Staatssteuer, Einkommen)',
  );
  const tariffName = divided
    ? t(
        'the rate of the income divided by 1.9 (StG § 44 Abs. 2)',
        'le taux du revenu divisé par 1,9 (StG § 44 al. 2)',
        'der Satz des durch 1,9 geteilten Einkommens (StG § 44 Abs. 2)',
        'l’aliquota del reddito diviso per 1,9 (StG § 44 Abs. 2)',
      )
    : t(
        'the tariff of StG § 44 Abs. 1',
        'le barème du StG § 44 al. 1',
        'der Tarif von StG § 44 Abs. 1',
        'la tariffa del StG § 44 Abs. 1',
      );
  const taxable = totals.taxableIncome.amount;
  const rate = incomeRate(P.incomeTariff.value, taxable, divisor);
  const rateText = (rate / 10 ** RATE_DECIMALS).toFixed(4);
  const yearly = incomeSimpleTax(P.incomeTariff.value, taxable, divisor);
  const simpleIncome = run
    ? yearRateLine({
        base: totals.taxableIncome,
        year: run.year.icc!.taxableIncome,
        unit: 100,
        tariff: (c) => [incomeSimpleTax(P.incomeTariff.value, c, divisor), 1],
        tariffName,
        decimals: RATE_DECIMALS,
        rateRound: 'near',
        step: 1,
        round: 'near',
        label: incomeLabel,
        sources: [
          P.incomeTariff.source,
          SO_PART_YEAR.sources.income,
          TAX_ROUNDING.source,
          ...divisorSources,
        ],
      })
    : (() => {
        const tr = new Trace().from(totals.taxableIncome).src(TAX_ROUNDING.source);
        tr.p(P.incomeTariff);
        tr.src(...divisorSources);
        return tr.line(
          yearly,
          incomeLabel,
          t(
            `${chf(taxable)} at ${tariffName.en}, about ${rateText} %: ${chf(yearly)}.`,
            `${chf(taxable)} selon ${tariffName.fr}, environ ${rateText.replace('.', ',')}${NB}%${NB}: ${chf(yearly)}.`,
            `${chf(taxable)}, ${divided ? tariffName.de : `nach ${tariffName.de.replace('der Tarif', 'dem Tarif')}`}, rund ${rateText} %: ${chf(yearly)}.`,
            `${chf(taxable)} secondo ${tariffName.it}, circa ${rateText.replace('.', ',')} %: ${chf(yearly)}.`,
          ),
        );
      })();
  const days = run ? daysText(run.py) : t('', '', '', '');
  const simpleWealth = (() => {
    const tr = new Trace().from(wealth.taxableWealth);
    const tariff = tr.p(P.wealthTariff);
    const full = wealthSimpleTax(tariff, wealth.taxableWealth.amount);
    if (run) tr.src(SO_PART_YEAR.sources.wealth);
    const amount = run ? forDaysTax(full, 1, run.py, 1, 'near') : full;
    return tr.line(
      amount,
      t(
        'Whole State tax on wealth (ganze Staatssteuer, Vermögen)',
        'Impôt cantonal entier sur la fortune (ganze Staatssteuer, Vermögen)',
        'Ganze Staatssteuer auf dem Vermögen',
        'Imposta cantonale intera sulla sostanza (ganze Staatssteuer, Vermögen)',
      ),
      t(
        `The wealth tariff (StG § 72) on ${chf(wealth.taxableWealth.amount)}${days.en}: ${chf(amount)}.`,
        `Le barème de la fortune (StG § 72) sur ${chf(wealth.taxableWealth.amount)}${days.fr}${NB}: ${chf(amount)}.`,
        `Der Vermögenstarif (StG § 72) auf ${chf(wealth.taxableWealth.amount)}${days.de}: ${chf(amount)}.`,
        `La tariffa della sostanza (StG § 72) su ${chf(wealth.taxableWealth.amount)}${days.it}: ${chf(amount)}.`,
      ),
    );
  })();
  const simpleAmount = simpleIncome.amount + simpleWealth.amount;
  const simple = new Trace()
    .src(MULTIPLIERS.source)
    .from(simpleIncome, simpleWealth)
    .line(
      simpleAmount,
      t(
        'Whole State tax (ganze Staatssteuer)',
        'Impôt cantonal entier (ganze Staatssteuer)',
        'Ganze Staatssteuer',
        'Imposta cantonale intera (ganze Staatssteuer)',
      ),
      t(
        `Income ${chf(simpleIncome.amount)} + wealth ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. The canton, the commune and the church each levy a percentage of it.`,
        `Revenu ${chf(simpleIncome.amount)} + fortune ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Le canton, la commune et l’Église en prélèvent chacun un pourcentage.`,
        `Einkommen ${chf(simpleIncome.amount)} + Vermögen ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Der Kanton, die Gemeinde und die Kirche erheben je einen Prozentsatz davon.`,
        `Reddito ${chf(simpleIncome.amount)} + sostanza ${chf(simpleWealth.amount)} = ${chf(simpleAmount)}. Il Cantone, il comune e la Chiesa ne prelevano ciascuno una percentuale.`,
      ),
    );

  // The canton's and the commune's tax, each its Steuerfuss of it.
  const levy = (percent: string, amount: number, fuss: Text) =>
    t(
      `${chf(simpleAmount)} x ${percent} % (${fuss.en}), to 5 centimes: ${chf(amount)}.`,
      `${chf(simpleAmount)} x ${percent.replace('.', ',')}${NB}% (${fuss.fr}), à 5 centimes${NB}: ${chf(amount)}.`,
      `${chf(simpleAmount)} x ${percent} % (${fuss.de}), auf 5 Rappen: ${chf(amount)}.`,
      `${chf(simpleAmount)} x ${percent.replace('.', ',')} % (${fuss.it}), a 5 centesimi: ${chf(amount)}.`,
    );
  const ct = new Trace().from(simple);
  const cantonalRate = ct.p(P.cantonalRate);
  const cantonalAmount = round5(simpleAmount * cantonalRate, 100);
  const cantonal = ct
    .src(MULTIPLIERS.source)
    .line(
      cantonalAmount,
      t(
        'State tax (Staatssteuer)',
        'Impôt cantonal (Staatssteuer)',
        'Staatssteuer',
        'Imposta cantonale (Staatssteuer)',
      ),
      levy(
        String(cantonalRate),
        cantonalAmount,
        t(
          `the canton’s Steuerfuss ${input.taxYear}`,
          `coefficient du canton ${input.taxYear}`,
          `Steuerfuss des Kantons ${input.taxYear}`,
          `moltiplicatore del Cantone ${input.taxYear}`,
        ),
      ),
    );
  const communalAmount = round5(simpleAmount * C.rateBp, 10_000);
  const communal = new Trace()
    .from(simple)
    .src(P.communes.source, MULTIPLIERS.source)
    .line(
      communalAmount,
      t(
        `Communal tax of ${C.name} (Gemeindesteuer)`,
        `Impôt communal de ${C.name} (Gemeindesteuer)`,
        `Gemeindesteuer von ${C.name}`,
        `Imposta comunale di ${C.name} (Gemeindesteuer)`,
      ),
      levy(
        percentOf(C.rateBp),
        communalAmount,
        t(
          'the commune’s Steuerfuss',
          'coefficient de la commune',
          'Steuerfuss der Gemeinde',
          'moltiplicatore del comune',
        ),
      ),
    );

  // The church tax, shared between the churches of the family (§ 249).
  let church: Line | null = null;
  if (input.church) {
    const { shares, num, den } = churchLevy(C, input.church);
    if (shares.length) {
      const amount = round5(simpleAmount * num, 10_000 * den);
      const each = (l: keyof Text) =>
        shares
          .map((s) => {
            const p = percentOf(C.church[s.church]);
            const percent = l === 'fr' || l === 'it' ? p.replace('.', ',') : p;
            const share = s.part === s.of ? '' : ` x ${s.part}/${s.of}`;
            return `${percent}${l === 'fr' ? NB : ' '}%${share} (${CONFESSION[s.church][l]})`;
          })
          .join(' + ');
      church = new Trace()
        .from(simple)
        .src(P.communes.source, CHURCH_RULE.source, MULTIPLIERS.source)
        .line(
          amount,
          t(
            'Church tax (Kirchensteuer)',
            'Impôt ecclésiastique (Kirchensteuer)',
            'Kirchensteuer',
            'Imposta di culto (Kirchensteuer)',
          ),
          t(
            `${chf(simpleAmount)} x ${each('en')}, to 5 centimes: ${chf(amount)}.`,
            `${chf(simpleAmount)} x ${each('fr')}, à 5 centimes${NB}: ${chf(amount)}.`,
            `${chf(simpleAmount)} x ${each('de')}, auf 5 Rappen: ${chf(amount)}.`,
            `${chf(simpleAmount)} x ${each('it')}, a 5 centesimi: ${chf(amount)}.`,
          ),
        );
    }
  }

  // The personal tax (§ 73): the canton's, the commune's, and a parish's of its members.
  const pt = new Trace().src(PERSONAL_RULE.source);
  const state = pt.p(P.personal);
  const own: Cited<number> = { value: C.personal, source: P.communes.source };
  const local = pt.p(own);
  const parish = (input.church?.adults ?? []).reduce(
    (s, c) => s + (c === 'none' ? 0 : (C.parishPersonal?.[c] ?? 0)),
    0,
  );
  const personalAmount = (state + local) * input.adults + parish;
  const each = `${chf(state)} + ${chf(local)}`;
  const personal = pt.line(
    personalAmount,
    t(
      'Personal tax (Personalsteuer)',
      'Impôt personnel (Personalsteuer)',
      'Personalsteuer',
      'Imposta personale (Personalsteuer)',
    ),
    t(
      `For each adult ${each} (canton and commune)${input.adults > 1 ? ` x ${input.adults}` : ''}${parish ? ` + ${chf(parish)} for the parish` : ''}: ${chf(personalAmount)}.`,
      `Par adulte ${each} (canton et commune)${input.adults > 1 ? ` x ${input.adults}` : ''}${parish ? ` + ${chf(parish)} pour la paroisse` : ''}${NB}: ${chf(personalAmount)}.`,
      `Pro erwachsene Person ${each} (Kanton und Gemeinde)${input.adults > 1 ? ` x ${input.adults}` : ''}${parish ? ` + ${chf(parish)} für die Kirchgemeinde` : ''}: ${chf(personalAmount)}.`,
      `Per ogni adulto ${each} (Cantone e comune)${input.adults > 1 ? ` x ${input.adults}` : ''}${parish ? ` + ${chf(parish)} per la parrocchia` : ''}: ${chf(personalAmount)}.`,
    ),
  );

  const totalAmount = cantonalAmount + communalAmount + (church?.amount ?? 0) + personalAmount;
  const term = `Staats- und Gemeindesteuern${church ? ', Kirchensteuer' : ''}, Personalsteuer`;
  const total = new Trace()
    .from(cantonal, communal, church ?? undefined, personal)
    .src(MULTIPLIERS.source)
    .line(
      totalAmount,
      t(
        `State and communal tax${church ? ', church tax' : ''} and personal tax (${term})`,
        `Impôt cantonal et communal${church ? ', impôt ecclésiastique' : ''} et impôt personnel (${term})`,
        `Staats- und Gemeindesteuern${church ? ', Kirchensteuer' : ''} und Personalsteuer`,
        `Imposta cantonale e comunale${church ? ', imposta di culto' : ''} e imposta personale (${term})`,
      ),
      t(
        `State ${chf(cantonalAmount)} + communal ${chf(communalAmount)}${church ? ` + church ${chf(church.amount)}` : ''} + personal tax ${chf(personalAmount)} = ${chf(totalAmount)}.`,
        `Cantonal ${chf(cantonalAmount)} + communal ${chf(communalAmount)}${church ? ` + ecclésiastique ${chf(church.amount)}` : ''} + impôt personnel ${chf(personalAmount)} = ${chf(totalAmount)}.`,
        `Staat ${chf(cantonalAmount)} + Gemeinde ${chf(communalAmount)}${church ? ` + Kirche ${chf(church.amount)}` : ''} + Personalsteuer ${chf(personalAmount)} = ${chf(totalAmount)}.`,
        `Cantonale ${chf(cantonalAmount)} + comunale ${chf(communalAmount)}${church ? ` + Chiesa ${chf(church.amount)}` : ''} + imposta personale ${chf(personalAmount)} = ${chf(totalAmount)}.`,
      ),
    );

  return {
    items,
    ...totals,
    divisor,
    ...(input.church ? { church: input.church } : {}),
    wealth: { items: wealthItems, ...wealth },
    taxes: { simpleIncome, simpleWealth, simple, cantonal, communal, church, personal, total },
  };
}

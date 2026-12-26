// The ordinary assessment after tax at source in a canton other than Geneva (nachträgliche
// ordentliche Veranlagung, taxation ordinaire ultérieure, tassazione ordinaria ulteriore), in words:
// what the dashboard's card shows from the canton's law, and what the chat says. The facts and the
// comparison are the same as Geneva's (./source-tax.ts, ./planning.ts); only the canton's names,
// cases, amounts and way to ask differ (packages/rules-ch/src/source-tax/cantons).
import { frenchSpacing } from '@taxpresso/questionnaire';
import {
  FEDERAL_SOURCE_TAX,
  type SourceTaxLaw,
  sourceTaxReasons,
  type SourceTaxReason,
  type Text,
} from '@taxpresso/rules-ch';
import { hasCantonTables } from '@taxpresso/rules-ch/source-tax-tables';
import type { CantonEntry } from './cantons.js';
import type { TouView } from './planning.js';
import { type SourceTax, sourceTaxLines } from './source-tax.js';
import { comparisonText, openPoints, touDay, undecided } from './tou-open.js';

/** What the dashboard's card says for the canton, each text in the reader's languages. */
export interface LawView {
  /** The canton's name. */
  place: Text;
  /** Tax at source, in the canton's official words. */
  tax: string;
  /** The ordinary assessment afterwards: its official name and its usual short one. */
  name: string;
  short: string;
  /** Each case that makes it compulsory, with the canton's own amounts. */
  reasons: Record<SourceTaxReason, Text>;
  /** The canton names a case and publishes no amount for it: a yes is for the tax office to settle. */
  noAmount: ('other_income' | 'taxable_wealth')[];
  /** Taxpresso has no tariff table for the canton: a salary alone gives no estimate. */
  noTable: boolean;
  /** Asking for it: what to do, and the official page or form. */
  request: { how: Text; url: string; label: Text; source: string };
  compulsory: { how: Text; source: string };
  notes: { text: Text; source: string }[];
}

/** The canton's notes for this household: some only help someone who has a choice. */
const notesFor = (law: SourceTaxLaw, mode: TouView['mode']) =>
  law.notes.filter((n) => !n.unlessCompulsory || (mode !== 'compulsory' && mode !== 'in_place'));

export function lawView(
  law: SourceTaxLaw,
  canton: CantonEntry,
  mode: TouView['mode'],
  leaving = false,
): LawView {
  return {
    place: canton.name,
    tax: law.names.tax,
    name: law.names.assessment,
    short: law.names.short,
    reasons: reasonsOf(law, canton.name),
    noAmount: [
      ...(law.otherIncome.kind === 'not_published' ? (['other_income'] as const) : []),
      ...(law.wealth.kind === 'not_published' ? (['taxable_wealth'] as const) : []),
    ],
    noTable: !hasCantonTables(law.canton),
    request: { ...law.request, how: spaced(law.request.how), label: spaced(law.request.label) },
    compulsory: { ...law.compulsory, how: spaced(law.compulsory.how) },
    notes: [
      ...(leaving && mode !== 'in_place' && mode !== 'compulsory'
        ? [{ text: leavingText(law).text, source: LEAVING_SOURCE }]
        : []),
      ...notesFor(law, mode).map((n) => ({ text: spaced(n.text), source: n.source })),
    ],
  };
}

const NB = '\u00a0';

/** The laws' files write French with ordinary spaces: here they stop breaking lines. */
function spaced(t: Text): Text {
  if (t.fr === undefined) return t;
  const fr = frenchSpacing(t.fr)
    .replace(/CHF (?=\d)/g, `CHF${NB}`)
    .replace(/(\d) (?=\d{3}|%)/g, `$1${NB}`);
  return { ...t, fr };
}

/** Each case in the canton's words, ready to show. */
export function reasonsOf(law: SourceTaxLaw, place: Text): Record<SourceTaxReason, Text> {
  const r = sourceTaxReasons(law, place);
  return {
    gross: spaced(r.gross),
    other_income: spaced(r.other_income),
    taxable_wealth: spaced(r.taxable_wealth),
    previous_tou: spaced(r.previous_tou),
    back_to_source: spaced(r.back_to_source),
  };
}

const WHO: Record<string, string> = { p1: 'you', p2: 'your spouse or partner' };
const chf = (centimes: number) => `CHF ${Math.round(centimes / 100).toLocaleString('en-US')}`;

/** What decides each compulsory case not known yet, and how Taxpresso learns it. */
export function openCases(tou: TouView, law: SourceTaxLaw, place: Text): string[] {
  const reasons = sourceTaxReasons(law, place);
  const how: Record<SourceTaxReason, string> = {
    gross:
      'the gross taxed at source of each person (the salary certificate, the benefits attestation, or a rough salary saved with set_fact plan.gross_salary)',
    other_income: `whether this holds for the household: "${reasons.other_income.en}" (ask yes or no; set_fact plan.tou_other_income, or the card)`,
    taxable_wealth: `whether this holds: "${reasons.taxable_wealth.en}" (ask yes or no; set_fact plan.tou_taxable_wealth, or the card)`,
    previous_tou: `whether they are assessed ordinarily (${law.names.short}) for an earlier year (its question, next_questions)`,
    back_to_source:
      'whether they were taxed ordinarily while married (its question, next_questions)',
  };
  return tou.reasons
    .filter((r) => r.status === 'unknown')
    .map((r) => how[r.id as SourceTaxReason] ?? r.id);
}

/** The assumptions of the comparison that read differently outside Geneva. */
function assumption(a: string, law: SourceTaxLaw, other: (a: string) => string): string {
  switch (a) {
    case 'ordinary_may_be_lower':
      return `The ordinary tax counts only flat deductions so far and average health premiums (no family deductions or childcare): the real one is likely lower, so the ${law.names.short} may be better than shown.`;
    case 'income_tax_only':
      return "Income tax only: with an ordinary assessment the wealth tax is due as well, on wealth above the canton's allowance.";
    case 'withheld_from_tariff':
      return 'Tax withheld worked out with the official tariff on the yearly gross salary; box 12 of the salary certificate has the real figure.';
    case 'same_pay_each_month':
      return law.model.value === 'month'
        ? `This canton takes the tax month by month, and the figure assumes the same pay each month: a 13th salary or a bonus paid at once is taxed at a higher rate that month, so the real figure is likely higher (${law.model.source}).`
        : `This canton takes the rate of the year's pay, and the figure assumes the same pay all year: fewer months of work or a bonus change it (${law.model.source}).`;
    case 'church_tax_left_out':
      return `The tax withheld can include church tax, and this ordinary tax doesn't: Taxpresso has no figure for it here. For whoever pays church tax the real ordinary tax is higher, so the ${law.names.short} gives back less, or costs more, than shown. Say so with the figure.`;
    default:
      return other(a);
  }
}

/** What the chat says about tax at source and the ordinary assessment (list_optimizations). */
export function assessmentText(
  tou: TouView,
  st: SourceTax | undefined,
  law: SourceTaxLaw,
  canton: CantonEntry,
  assumptionText: (a: string) => string,
): string[] {
  const { short, assessment, tax } = law.names;
  const place = canton.name;
  const words = sourceTaxReasons(law, place);
  const lines = [
    '',
    `Tax at source (${tax}): facts Taxpresso worked out, never ask for them:`,
    ...(st ? sourceTaxLines(st, 'en') : []).map(
      (l) =>
        `- ${l.text}${l.estimate ? ' Say it is an estimate.' : ''}${l.source ? ` (${l.source})` : ''}`,
    ),
  ];
  if (tou.missingWithheld.length) {
    lines.push(
      `- What gives the tax withheld for ${tou.missingWithheld.map((p) => WHO[p]).join(' and ')}: the documents above. If a payslip shows another tariff, save it with set_fact (plan.source_tax_tariff, with its last letter); if an official statement shows the year's tax, save it (plan.source_tax_withheld). Never ask the user for either.`,
    );
  }
  lines.push('', `Ordinary assessment after tax at source (${assessment}, ${short}):`);
  const reasons = tou.reasons
    .filter((r) => r.status === (tou.mode === 'compulsory' ? 'yes' : 'check'))
    .map((r) => `${words[r.id as SourceTaxReason]?.en ?? r.id} (${r.source})`);
  const credited = `the tax withheld at source counts towards the ordinary tax, without interest (${tou.facts.withheldCredited})`;
  const notes = notesFor(law, tou.mode).map((n) => `- ${n.text.en} (${n.source})`);
  const passed = tou.deadlinePassed ? ' (passed)' : '';
  if (tou.mode === 'in_place') {
    lines.push(
      `- A fact, not a choice: it is already in place and stays every year while taxed at source, the spouse included (${tou.facts.everyYearAfter}); ${credited}. Nothing to compare or decide: prepare the ordinary return.`,
      ...notes,
    );
    return lines;
  }
  if (tou.mode === 'compulsory') {
    lines.push(
      `- A fact, not a choice: it is compulsory (${reasons.join('; ')}). ${law.compulsory.how.en} (${law.compulsory.source}) By ${touDay(tou)}${passed}; ${credited}. Nothing to compare or decide: prepare the ordinary return.`,
      ...notes,
    );
    return lines;
  }
  if (tou.mode === 'unknown') {
    lines.push(
      `- Whether it is compulsory isn't known yet (${tou.facts.compulsoryCases}): ${openCases(tou, law, place).join('; ')}. No decision before that.`,
    );
  }
  if (tou.mode === 'check') {
    lines.push(
      `- It may be compulsory: ${reasons.join('; ')}. ${openPoints(tou, place).join(' ')} Say what is open. Not a choice yet: nothing can be declined, and the tax at source isn't final.`,
    );
  }
  if (tou.problem === 'mixed_couple') {
    lines.push(
      `- Only one of the couple is taxed at source; the other isn't and has income of their own. Taxpresso doesn't compare for this household: suggest asking the tax office (${law.facts.mixedCouple}).`,
    );
  } else if (tou.problem === 'benefits_unknown') {
    lines.push(
      '- No comparison yet: the benefits attestation (amount and tax taken at source) is missing, and the ordinary tax would leave the benefits out.',
    );
  } else if (tou.problem === 'income_not_counted') {
    lines.push(
      '- No comparison: there is a pension (or self-employment income) in the household, which the comparison does not count yet. The tax office can say which is better.',
    );
  } else if (tou.problem === 'property_not_counted') {
    lines.push(
      '- No comparison: the ordinary tax would leave out the property they own, until Taxpresso has its rental value or rent and can prepare it.',
    );
  }
  if (tou.ordinary) {
    lines.push(
      `- Ordinary tax, estimated: ${chf(tou.ordinary.totalCentimes)}. Assumptions: ${tou.assumptions.map((a) => assumption(a, law, assumptionText)).join(' ')}`,
    );
  }
  lines.push(...comparisonText(tou, st, `the ${short}`));
  const leaving = st?.period?.kind === 'departure' ? leavingText(law) : undefined;
  if (leaving) {
    lines.push(`- ${leaving.text.en} ${leaving.why.en} (${leaving.source})`);
  }
  lines.push(
    `- A choice only once none of the compulsory cases applies (${tou.facts.compulsoryCases}). Deadline: ${touDay(tou)}${passed} (${tou.facts.deadline}). A request can't be withdrawn, even if the result is worse (${tou.facts.irrevocable}), and it applies every year after while taxed at source, the spouse included (${tou.facts.everyYearAfter}).`,
    tou.decision
      ? `- Decision recorded: ${tou.decision.choice === 'request' ? `will ask for the ${short}` : 'not this year'} (${tou.decision.decidedAt.slice(0, 10)}).${undecided(tou)}`
      : '- No decision yet. Record only what the user explicitly chooses, with decide_optimization.',
    `- The user sends the request themselves: ${law.request.how.en} ${law.request.url} (${law.request.source}).`,
    ...notes,
  );
  return lines;
}

/** The day a request goes in for someone who leaves Switzerland, and where it is written. */
export const LEAVING_SOURCE = FEDERAL_SOURCE_TAX.leaving;

/**
 * Leaving Switzerland while taxed at source: a request counts only until the notice of departure is
 * given to the authority, whatever the day of the move (LIFD art. 89a al. 3; circular 45 ch. 11.3).
 */
export function leavingText(law: SourceTaxLaw): {
  text: Required<Text>;
  why: Required<Text>;
  source: string;
} {
  const { short, assessment } = law.names;
  const name = `${assessment}, ${short}`;
  return {
    text: {
      en: `Ask for the ordinary assessment (${name}) before you give notice of your departure.`,
      fr: `Demandez la taxation ordinaire (${name}) avant d’annoncer votre départ.`,
      de: `Beantrage die ordentliche Veranlagung (${name}), bevor du dich abmeldest.`,
      it: `Chiedi la tassazione ordinaria (${name}) prima di annunciare la partenza.`,
    },
    why: {
      en: 'Taxed at source and leaving Switzerland: the time to ask ends when you give notice of your departure, not on 31 March and not on the day you move.',
      fr: `Imposé à la source et sur le départ${NB}: le délai pour la demander prend fin quand vous annoncez votre départ, et non au 31 mars ni au jour du déménagement.`,
      de: 'An der Quelle besteuert und Wegzug: Die Frist für den Antrag endet mit deiner Abmeldung, nicht am 31. März und nicht am Tag des Umzugs.',
      it: 'Imposta alla fonte e partenza: il termine per chiederla finisce quando annunci la partenza, non il 31 marzo e non il giorno del trasloco.',
    },
    source: LEAVING_SOURCE,
  };
}

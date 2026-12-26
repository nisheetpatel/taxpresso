// How a lump sum from the 2nd pillar or pillar 3a (Kapitalleistung aus Vorsorge, prestation en
// capital) reads on the canton's own return: the code printed for its line, when there is one, and
// whether the form only asks for a tick. The engine keys its lump sums by the line of the canton's
// form map (LumpSumLaw.line), and some returns number no line for them: that key is never shown.
import { text as t, type Text } from '@taxpresso/rules-ch';
import type { FinalCheckLumpSums } from '@taxpresso/rules-ge';
import type { CantonEntry } from './cantons.js';
import type { Workspace } from './workspace.js';

const rubricOf = (canton: CantonEntry | undefined, taxYear: number, line: string) =>
  canton?.filing.formMap(taxYear).rubrics.find((r) => r.key === line);

/** The code the return prints for a lump sum's line: '' when it prints none. */
export function lumpSumCode(
  canton: CantonEntry | undefined,
  taxYear: number,
  line: string,
): string {
  const rubric = rubricOf(canton, taxYear, line);
  return rubric ? (rubric.code ?? '') : line;
}

/** A line's code as shown beside its label: '' where the canton's lines have no numbers here. */
export const shownCode = (canton: CantonEntry | undefined, code: string): string =>
  canton?.filing.uncoded ? '' : code;

export const PILLAR_WORDS: Readonly<Record<'pillar2' | 'pillar3a', Text>> = {
  pillar2: t('2nd pillar', '2e pilier', '2. Säule', '2° pilastro'),
  pillar3a: t('pillar 3a', '3e pilier A', 'Säule 3a', 'pilastro 3a'),
};

/** What the final check says of the lump sums in a canton other than Geneva. */
export function lumpSumCheckWords(
  canton: CantonEntry,
  taxYear: number,
): FinalCheckLumpSums | undefined {
  const law = canton.rules.lumpSum;
  if (!law) return undefined;
  return {
    term: law.form.term,
    code: (line) => lumpSumCode(canton, taxYear, line),
    tick: (line) => rubricOf(canton, taxYear, line)?.format === 'tick',
    together: law.together,
    sources: `${law.form.source}; ${law.source}`,
  };
}

// What the assistant asks about a lump sum someone said they received: roughly how much, for an
// estimate of its separate tax at once, then the attestation, which gives the amount, the date and
// the reason (docs/design/simple.md, "The first figure"; packages/rules-ch, capital/ledger.ts).

const PEOPLE = ['p1', 'p2'] as const;
/** The rough amount of each pillar, by what the question calls it. */
const ROUGH_KEY = {
  pillar2: 'plan.capital_pillar2',
  pillar3a: 'plan.capital_pillar3a',
} as const;
type Pillar = keyof typeof ROUGH_KEY;

export const isRoughLumpSum = (key: string): boolean =>
  key === ROUGH_KEY.pillar2 || key === ROUGH_KEY.pillar3a;

/** The canton's rules tax lump sums, Geneva's own included. */
const taxesThem = (ws: Workspace): boolean => {
  const canton = ws.canton().canton;
  return canton?.code === 'GE' || Boolean(canton?.rules.lumpSum);
};

/** Who said they received which, and gave no figure of it, rough or from an attestation. */
function withoutAmount(ws: Workspace): { person: (typeof PEOPLE)[number]; pillar: Pillar }[] {
  if (!taxesThem(ws)) return [];
  const answers = ws.snapshot().answers;
  const items = ws.estimate().result?.capital?.items ?? [];
  return PEOPLE.flatMap((person) => {
    const which = answers.get(`profile.pension_capital|${person}`);
    if (!Array.isArray(which)) return [];
    return (Object.keys(ROUGH_KEY) as Pillar[])
      .filter((pillar) => (which as unknown[]).includes(pillar))
      .filter((pillar) => !items.some((i) => i.person === person && i.pillar === pillar))
      .map((pillar) => ({ person, pillar }));
  });
}

/** Asks for the rough amount of every lump sum without a figure; '' when there is none to ask for. */
export function askRoughLumpSum(ws: Workspace): string {
  // An earlier year takes its documents' figures: a rough amount is refused there.
  const open = ws.takesRoughIncome() ? withoutAmount(ws) : [];
  if (!open.length) return '';
  const where = open.map((o) => `${ROUGH_KEY[o.pillar]}, person ${o.person}`).join('; ');
  return `For the lump sum they took out, ask roughly how much it was, before tax, and save it with set_fact (${where}): an estimate of its separate tax until the attestation is in.`;
}

/** After a rough amount: the answer that makes Taxpresso ask for its attestation, if not given yet. */
export function lumpSumAnswerHint(ws: Workspace, key: string, person: string): string {
  const answers = ws.snapshot().answers;
  const pillar: Pillar = key === ROUGH_KEY.pillar3a ? 'pillar3a' : 'pillar2';
  const which = answers.get(`profile.pension_capital|${person}`);
  if (Array.isArray(which) && (which as unknown[]).includes(pillar)) return '';
  const special = answers.get('profile.special|household');
  const said = Array.isArray(special) ? special : [];
  const list = (values: readonly unknown[]) => JSON.stringify(values);
  const first = said.includes('pension_capital')
    ? ''
    : `special ${list([...said, 'pension_capital'])}, then `;
  const both = [...(Array.isArray(which) ? (which as unknown[]) : []), pillar];
  return ` If they did take it out this year, save that too, so its attestation is asked for: answer_question ${first}pension_capital:${person} ${list(both)}.`;
}

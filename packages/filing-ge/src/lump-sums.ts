// A lump sum from the 2nd pillar or pillar 3a (Kapitalleistung aus Vorsorge, prestation en capital)
// on the return of a canton other than Geneva: every form asks for it apart from the income, in its
// own way. One box for the year, a line per payment with its date, a box per person, or a tick with
// the attestation to add. Each canton's form map says which (packages/filing-<c>/src/form-map.ts);
// the lines themselves and the values are made here. Geneva's 98.12 is in its own form map.
import type { FactStatus } from '@taxpresso/ledger';
import { label, type LumpSumItem, type TaxResult } from '@taxpresso/rules-ch';
import type {
  FormColumn,
  FormItem,
  FormPart,
  FormPerson,
  FormRubric,
  FormSection,
  Gloss,
} from './form.js';

/** Where a lump sum goes: a rubric's key, and how the form wants it. */
export interface LumpSumPlace {
  code: string;
  /** `household`: one box for the year's lump sums, whoever received them. */
  person?: 'household';
  /** The form asks only whether there was one. */
  tick?: true;
  /** A line for each payment. */
  each?: true;
  /** The rubric's column, when it isn't 'amount'. */
  column?: FormColumn;
}

const GLOSS = {
  total: label(
    'Lump sums of the year from the 2nd pillar and pillar 3a, added up: taxed apart from your income',
    'Prestations en capital de l’année du 2e pilier et du 3e pilier A, additionnées : imposées à part de vos revenus',
  ),
  each: label(
    'A lump sum from the 2nd pillar or pillar 3a, one line per payment: taxed apart from your income',
    'Une prestation en capital du 2e pilier ou du 3e pilier A, une ligne par versement : imposée à part de vos revenus',
  ),
  pillar2: label(
    'Lump sums from a pension fund or a vested benefits account (2nd pillar): taxed apart from your income',
    'Prestations en capital d’une caisse de pension ou d’un compte de libre passage (2e pilier) : imposées à part de vos revenus',
  ),
  pillar3a: label(
    'Lump sums from pillar 3a: taxed apart from your income',
    'Prestations en capital du 3e pilier A : imposées à part de vos revenus',
  ),
  tick: label(
    'A lump sum from the 2nd pillar or pillar 3a, not taxed yet: tick it, and add its attestation',
    'Une prestation en capital du 2e pilier ou du 3e pilier A, pas encore imposée : cochez, et joignez son attestation',
  ),
};
const frTypo = (x: Gloss): Gloss => ({ ...x, fr: x.fr.replace(/ ?: /g, '\u00a0: ') });

/** One line of a form for lump sums, in the words every canton shares. */
export function lumpSumRubric<Page extends string>(o: {
  key: string;
  /** The code printed, when there is one. */
  code?: string;
  page: Page;
  section: string;
  label: string;
  what: keyof typeof GLOSS;
  person?: FormPerson;
  parts?: readonly FormPart[];
  role?: 'input' | 'total';
  /** A box to tick, not an amount ('tick' is always one). */
  tick?: true;
  /** The form's word for the date it was paid, when it asks. */
  date?: string;
  /** Lines printed, for a line per payment. */
  repeats?: number;
  /** The column whose heading fits, where the canton's 'amount' is another one (its deductions). */
  column?: FormColumn;
  source: string;
}): FormRubric<Page> {
  return {
    key: o.key,
    ...(o.code ? { code: o.code } : {}),
    page: o.page,
    section: o.section,
    person: o.person ?? 'household',
    label: o.label,
    gloss: frTypo(GLOSS[o.what]),
    nature: 'info',
    role: o.role ?? 'input',
    format: o.tick || o.what === 'tick' ? 'tick' : 'money',
    columns: [o.column ?? 'amount'],
    ...(o.parts ? { parts: o.parts } : {}),
    ...(o.repeats ? { repeats: o.repeats } : {}),
    ...(o.date ? { lineFields: [{ id: 'date', label: o.date, format: 'date' as const }] } : {}),
    supported: true,
    source: o.source,
  };
}

/** The section of a form its lump sums are in. */
export const lumpSumSection = (id: string, title: string): FormSection => ({
  id,
  title,
  gloss: label('Lump sums, taxed apart', 'Prestations en capital, imposées à part'),
});

function statusOf(items: readonly LumpSumItem[]): FactStatus {
  if (items.some((i) => i.needsOk)) return 'extracted';
  return items.some((i) => i.estimates?.length || i.incomplete) ? 'estimate' : 'computed';
}

/**
 * The lump sums of a return on its form: `places` says where each one goes. Lump sums for the same
 * box add up; a box with a date gets it when there is only one payment in it.
 */
export function lumpSumFormItems(
  r: Pick<TaxResult, 'capital'>,
  places: (item: LumpSumItem) => readonly LumpSumPlace[],
): FormItem[] {
  const cells = new Map<string, { place: LumpSumPlace; items: LumpSumItem[]; line: number }>();
  (r.capital?.items ?? []).forEach((item, n) => {
    for (const place of places(item)) {
      const id = [
        place.code,
        place.person ?? item.person,
        ...(place.each ? [item.id ?? n] : []),
      ].join('|');
      const cell = cells.get(id);
      if (cell) cell.items.push(item);
      else cells.set(id, { place, items: [item], line: n });
    }
  });
  return [...cells.values()].map(({ place, items, line }) => {
    const first = items[0]!;
    const facts = [...new Set(items.flatMap((i) => i.facts ?? []))];
    const date = items.length === 1 ? first.date : undefined;
    return {
      code: place.code,
      person: place.person ?? first.person,
      column: place.column ?? 'amount',
      ...(place.each ? { instance: first.id ?? `lump-sum-${line}` } : {}),
      ...(place.tick ? { tick: true } : { amount: items.reduce((s, i) => s + i.amount, 0) }),
      ...(date ? { fields: { date } } : {}),
      status: statusOf(items),
      source: { ...(facts.length ? { facts } : {}), rule: first.sources.join('; ') },
    };
  });
}

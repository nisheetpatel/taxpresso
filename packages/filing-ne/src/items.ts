// The values to type on the Neuchâtel return, from Neuchâtel's engine (@taxpresso/rules-ne): the
// totals of annexes 1, 2 and 5, which carry to page 2; every line of page 2 it computes, deductions
// as positive amounts, each person's in their column where the form has one (lines 1.11 to 2.6) and
// both persons added up where it takes one amount; the form's own totals (2.6, 2.7, 5.5, 6.15, 6.16,
// 6.19, 7.4) and the taxable income and wealth (11). In whole francs, centimes dropped. The engine keeps the parts of
// a line apart ("6.4-repas"); the form has one amount, so they are added up here. The return has no
// federal part. Pure: the copy panel (@taxpresso/filing-ge, buildCopyPanel) places them on the form
// map (./form-map.ts).
import {
  COLUMN_LABELS,
  PART_LABELS,
  weakestStatus,
  type CopyLabels,
  type FormColumn,
  type FormItem,
} from '@taxpresso/filing-ge';
import type { FactStatus } from '@taxpresso/ledger';
import type { Line } from '@taxpresso/rules-ch';
import { lineNumber, type Item, type NeTaxResult } from '@taxpresso/rules-ne';

/** How the Neuchâtel return heads its columns and its persons (guide p. 7 and 16). */
export const NE_COPY_LABELS: CopyLabels = {
  columns: {
    ...COLUMN_LABELS,
    icc: {
      label: 'Revenu',
      gloss: {
        en: 'income column (the tax office derives the federal tax from it)',
        fr: 'colonne du revenu (l’administration en tire l’impôt fédéral)',
        de: 'Einkommensspalte (das Steueramt leitet daraus die Bundessteuer ab)',
        it: 'colonna del reddito (l’ufficio di tassazione ne ricava l’imposta federale)',
      },
    },
    wealth: {
      label: 'Fortune',
      gloss: {
        en: 'wealth column, value on 31 December',
        fr: 'colonne de la fortune, au 31 décembre',
        de: 'Vermögensspalte, Wert am 31. Dezember',
        it: 'colonna della sostanza, al 31 dicembre',
      },
    },
  },
  parts: {
    ...PART_LABELS,
    A: {
      label: 'Contribuable colonne A',
      gloss: { en: 'column A', fr: 'colonne A', de: 'Spalte A', it: 'colonna A' },
    },
    B: {
      label: 'Contribuable colonne B',
      gloss: { en: 'column B', fr: 'colonne B', de: 'Spalte B', it: 'colonna B' },
    },
    children: {
      label: 'Enfants',
      gloss: { en: 'children', fr: 'enfants', de: 'Kinder', it: 'figli' },
    },
  },
};

/** Not final while a value needs the user's OK, or rests on an estimate or a part only. */
function statusOf(l: Line): FactStatus {
  if (l.needsOk) return 'extracted';
  if (l.estimates?.length || l.incomplete) return 'estimate';
  return 'computed';
}

/** What a business's loss, or a home's upkeep and debts, can take below zero. */
const SIGNED = new Set([
  '1.21',
  '1.22',
  '1.24',
  '2.6',
  '2.7',
  'A5-N',
  '4.1',
  '5.5',
  '6.16',
  '6.19',
]);

/** Whole francs, the centimes dropped: "Arrondir au franc inférieur (abandon des centimes)" (guide p. 7). */
const francs = (centimes: number) => Math.trunc(centimes / 100) * 100;

/** One or several of the engine's lines as one value of the form, in its column. */
function value(
  code: string,
  person: Item['person'],
  lines: readonly Line[],
  column: FormColumn,
): FormItem {
  const total = francs(lines.reduce((s, l) => s + l.amount, 0));
  const facts = [...new Set(lines.flatMap((l) => l.facts ?? []))];
  return {
    code,
    person,
    column,
    amount: SIGNED.has(code) ? total : Math.abs(total),
    status: weakestStatus(lines.map(statusOf)),
    source: {
      ...(facts.length ? { facts } : {}),
      rule: [...new Set(lines.flatMap((l) => l.sources))].join('; '),
    },
  };
}

/** Lines 1.11 to 2.5: an amount for each person. */
const byPerson = (code: string) => /^[12]\./.test(code);
/** Column A is the person's own when an amount isn't one person's: child support received. */
const columnOf = (person: Item['person']): Item['person'] => (person === 'p2' ? 'p2' : 'p1');

/** Every value Neuchâtel's engine gives for its return, as form items. */
export function neuchatelFormItems(r: NeTaxResult): FormItem[] {
  const f = r.icc ?? r.form;
  if (!f) return [];
  const out: FormItem[] = [];
  const R: FormColumn = 'icc';
  const W: FormColumn = 'wealth';
  const income = (code: string) => f.items.filter((i) => i.code === code);
  const wealth = (code: string) => f.wealth.items.filter((i) => i.code === code);
  const add = (
    code: string,
    lines: readonly Line[],
    column: FormColumn,
    person: Item['person'] = 'household',
  ) => {
    if (lines.length) out.push(value(code, person, lines, column));
  };
  const each = (code: string, lines: readonly Item[], column: FormColumn) => {
    for (const p of ['p1', 'p2'] as const)
      add(
        code,
        lines.filter((l) => columnOf(l.person) === p),
        column,
        p,
      );
  };

  // Annex 1: the income, the costs of keeping the securities, and the totals carried to 3.1.
  add('A1-R', income('3.1'), R);
  add('A1-C', income('3.1-frais'), R);
  add('A1-T', [...income('3.1'), ...income('3.1-frais')], R);
  add('A1-T', wealth('3.1'), W);

  // Annex 2: professional costs, life insurance, pension savings and debts.
  each('A2-A', income('6.4-trajet'), R);
  each('A2-B', income('6.4-repas'), R);
  each('A2-C', income('6.4-autres'), R);
  add('A2-V', wealth('5.2'), W);
  each('A2-LPP', income('6.1-lpp'), R);
  each('A2-3A', income('6.1-3a'), R);
  add('A2-I', income('6.2'), R);
  add('A2-D', wealth('6.2'), W);

  // Annex 5: the home its owners live in.
  add('A5-F', wealth('4.1'), W);
  add('A5-R', income('4.1'), R);
  add('A5-E', income('4.1-entretien'), R);
  add('A5-N', [...income('4.1'), ...income('4.1-entretien')], R);

  // Page 2: the lines, each once, their parts and, from 3 on, both persons added up.
  const lines = [...new Set(f.items.map((i) => lineNumber(i.code)))];
  const on = (line: string) => f.items.filter((i) => lineNumber(i.code) === line);
  for (const line of lines) {
    if (byPerson(line)) each(line, on(line), R);
    else add(line, on(line), R);
  }
  const people = f.items.filter((i) => byPerson(i.code));
  each('2.6', people, R);
  add(
    '2.7',
    people.filter((i) => i.person === 'p2'),
    R,
  );
  const deductions = f.items.filter((i) => /^6\.(\d|1[0-4])(-|$)/.test(i.code));
  const social = f.items.filter((i) => i.code.startsWith('7.'));
  add('5.5', [f.grossIncome], R);
  add('6.15', deductions, R);
  add('6.16', [f.netIncome], R);
  add('6.19', [f.incomeAfterCosts], R);
  add('7.4', social, R);
  add('11', [f.taxableIncome], R);

  // The wealth column, only when there is something in it.
  if (f.wealth.items.length) {
    for (const line of [...new Set(f.wealth.items.map((i) => i.code))]) {
      if (byPerson(line)) each(line, wealth(line), W);
      else add(line, wealth(line), W);
    }
    add('5.5', [f.wealth.grossWealth], W);
    add('6.15', wealth('6.2'), W);
    add('6.16', [f.wealth.netWealth], W);
    add('6.19', [f.wealth.netWealth], W);
    add('11', [f.wealth.taxableWealth], W);
  }
  return out;
}

/** The line a ledger value goes to on the Neuchâtel return (the final check's titles). */
const LINE_OF_KEY: Record<string, string> = {
  'salary.base': '1.11',
  'salary.gross': '1.11',
  'salary.net': '1.11',
  'salary.social_contributions': '1.11',
  'salary.lpp_ordinary': '1.11',
  'salary.lpp_buyin': '1.11',
  'pillar3a.paid': 'A2-3A',
  'lpp.buyin': 'A2-LPP',
  'replacement.amount': '1.42',
  'pension.amount': '2.1',
  'health.premiums': '6.8',
  'health.subsidy': '6.8',
  'avs.contributions_year': '1.21',
  'avs.contributions_earlier': '1.21',
  'avs.family_allowances': '1.13',
  'debt.interest': 'A2-I',
  'debt.balance': 'A2-D',
  'property.rental_value': 'A5-R',
  'property.tax_value': 'A5-F',
  'property.upkeep': 'A5-E',
  'childcare.costs': '6.13',
  'medical.costs': '6.17',
  'donation.amount': '6.18',
};

/** The business line is the column's: 1.21 for person 1, 1.22 for person 2. */
export function neuchatelLineOf(key: string, person?: string): string | undefined {
  const line = LINE_OF_KEY[key];
  return line === '1.21' && person === 'p2' ? '1.22' : line;
}

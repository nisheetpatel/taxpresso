// The values to type on the Thurgau return, from Thurgau's engine (@taxpresso/rules-tg): every line of
// the income, the deductions as positive amounts, the wealth, and the sums between them down to the
// taxable income and wealth. In whole francs. The return has no federal part: the tax office derives
// the federal tax from it. Pure: the copy panel (@taxpresso/filing-ge, buildCopyPanel) places them on
// the form map (./form-map.ts).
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
import type { Item, TgTaxResult } from '@taxpresso/rules-tg';

/** How the columns and the persons are headed: income and wealth, Person 1 and Person 2. */
export const TG_COPY_LABELS: CopyLabels = {
  columns: {
    ...COLUMN_LABELS,
    icc: {
      label: 'Einkommen',
      gloss: {
        en: 'income (the tax office derives the federal tax from it)',
        fr: 'revenu (l’administration en tire l’impôt fédéral)',
        de: 'Einkommen (das Steueramt leitet daraus die Bundessteuer ab)',
        it: 'reddito (l’ufficio di tassazione ne ricava l’imposta federale)',
      },
    },
    wealth: {
      label: 'Vermögen',
      gloss: {
        en: 'wealth on 31 December',
        fr: 'fortune au 31 décembre',
        de: 'Vermögen am 31. Dezember',
        it: 'sostanza al 31 dicembre',
      },
    },
    amount: {
      label: 'Betrag',
      gloss: { en: 'amount', fr: 'montant', de: 'Betrag', it: 'importo' },
    },
  },
  parts: {
    ...PART_LABELS,
    A: {
      label: 'Person 1',
      gloss: { en: 'person 1', fr: 'personne 1', de: 'Person 1', it: 'persona 1' },
    },
    B: {
      label: 'Person 2',
      gloss: { en: 'person 2', fr: 'personne 2', de: 'Person 2', it: 'persona 2' },
    },
    children: {
      label: 'Kinder',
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
  'selbstaendig-p1',
  'selbstaendig-p2',
  'total-einkuenfte',
  'nettoeinkommen',
  'reineinkommen',
  'reinvermoegen',
]);

/** One line of the engine as one value of the return. */
function value(code: string, person: Item['person'], line: Line, column: FormColumn): FormItem {
  return {
    code,
    person,
    column,
    amount: SIGNED.has(code) ? line.amount : Math.abs(line.amount),
    status: weakestStatus([statusOf(line)]),
    source: {
      ...(line.facts?.length ? { facts: line.facts } : {}),
      rule: line.sources.join('; '),
    },
  };
}

/** Whose line it is: its code says it, whatever the item's own person. */
const personOf = (i: Item): Item['person'] =>
  i.code.endsWith('-p1') ? 'p1' : i.code.endsWith('-p2') ? 'p2' : 'household';

/** Every value Thurgau's engine gives for its return, as form items. */
export function thurgauFormItems(r: TgTaxResult): FormItem[] {
  const f = r.icc;
  if (!f) return [];
  const out: FormItem[] = [];
  const add = (code: string, line: Line, column: FormColumn) =>
    out.push(value(code, 'household', line, column));
  for (const i of f.items) out.push(value(i.code, personOf(i), i, 'icc'));
  add('total-einkuenfte', f.grossIncome, 'icc');
  add('total-abzuege', f.totalDeductions, 'icc');
  add('nettoeinkommen', f.netIncomeBase, 'icc');
  add('reineinkommen', f.netIncome, 'icc');
  add('steuerbares-einkommen', f.taxableIncome, 'icc');
  // The wealth, only when there is something in it.
  const wealth = f.wealth;
  if (wealth.items.some((i) => !i.code.startsWith('freibetrag'))) {
    for (const i of wealth.items) out.push(value(i.code, personOf(i), i, 'wealth'));
    add('total-vermoegen', wealth.grossWealth, 'wealth');
    add('reinvermoegen', wealth.netWealth, 'wealth');
    add('steuerbares-vermoegen', wealth.taxableWealth, 'wealth');
  }
  return out;
}

/** The line a ledger value goes to, by its name here; a person's line without its "-p1". */
const LINE_OF_KEY: Record<string, string> = {
  'salary.base': 'lohn-',
  'salary.gross': 'lohn-',
  'salary.net': 'lohn-',
  'salary.social_contributions': 'lohn-',
  'salary.lpp_ordinary': 'lohn-',
  'salary.lpp_buyin': 'lohn-',
  'pillar3a.paid': 'saeule3a-',
  'lpp.buyin': 'einkauf-',
  'replacement.amount': 'ersatz-',
  'pension.amount': 'rente-',
  'health.premiums': 'versicherung',
  'health.subsidy': 'versicherung',
  'avs.contributions_year': 'selbstaendig-',
  'avs.contributions_earlier': 'selbstaendig-',
  'avs.family_allowances': 'familienzulagen',
  'debt.interest': 'schuldzinsen',
  'debt.balance': 'privatschulden',
  'property.rental_value': 'eigenmietwert',
  'property.tax_value': 'v-liegenschaft',
  'property.upkeep': 'unterhalt-liegenschaft',
  'childcare.costs': 'drittbetreuung',
  'medical.costs': 'krankheit',
  'donation.amount': 'zuwendungen',
};

export function thurgauLineOf(key: string, person?: string): string | undefined {
  const line = LINE_OF_KEY[key];
  return line?.endsWith('-') ? `${line}${person === 'p2' ? 'p2' : 'p1'}` : line;
}

// The values to type on the Solothurn return, from Solothurn's engine (@taxpresso/rules-so): every
// line it computes, deductions as positive amounts, each person's apart where the line is one
// person's, the totals the law names, and the wealth when there is some. The return's own totals
// check them. Pure: the copy panel (@taxpresso/filing-ge, buildCopyPanel) places them on the form
// map (./form-map.ts).
import {
  COLUMN_LABELS,
  PART_LABELS,
  type CopyLabels,
  type FormColumn,
  type FormItem,
} from '@taxpresso/filing-ge';
import type { FactStatus } from '@taxpresso/ledger';
import type { Line } from '@taxpresso/rules-ch';
import { INCOME, SOCIAL, type Item, type SoTaxResult } from '@taxpresso/rules-so';
import { PER_PERSON } from './form-map.js';

export const SO_COPY_LABELS: CopyLabels = {
  columns: {
    ...COLUMN_LABELS,
    icc: {
      label: 'Staatssteuer',
      gloss: {
        en: 'cantonal tax',
        fr: 'impôt cantonal',
        de: 'Kantonssteuer',
        it: 'imposta cantonale',
      },
    },
    ifd: {
      label: 'Direkte Bundessteuer',
      gloss: { en: 'federal tax', fr: 'impôt fédéral', de: 'Bundessteuer', it: 'imposta federale' },
    },
    wealth: {
      label: 'Wert am 31.12.',
      gloss: {
        en: 'value on 31 December',
        fr: 'valeur au 31 décembre',
        de: 'Wert am 31. Dezember',
        it: 'valore al 31 dicembre',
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

/** What a business's loss can take below zero: its sign is typed. */
const SIGNED = new Set(['selbstaendig', 'einkuenfte', 'reineinkommen', 'geschaeftsvermoegen']);

function one(code: string, person: Item['person'], line: Line, column: FormColumn): FormItem {
  return {
    code,
    person: PER_PERSON.has(code) ? person : 'household',
    column,
    amount: SIGNED.has(code) ? line.amount : Math.abs(line.amount),
    status: statusOf(line),
    source: {
      ...(line.facts?.length ? { facts: line.facts } : {}),
      rule: line.sources.join('; '),
    },
  };
}

/** Every value Solothurn's engine gives for the return, as form items. */
export function solothurnFormItems(r: SoTaxResult): FormItem[] {
  const icc = r.icc;
  if (!icc) return [];
  const total = (code: string, line: Line, column: FormColumn = 'amount') =>
    one(code, 'household', line, column);
  const own = (of: (code: string) => boolean) =>
    icc.items.filter((i) => of(i.code)).map((i) => one(i.code, i.person, i, 'amount'));
  return [
    ...own((c) => INCOME.has(c)),
    total('einkuenfte', icc.grossIncome),
    ...own((c) => !INCOME.has(c) && !SOCIAL.has(c)),
    total('abzuege', icc.totalDeductions),
    total('reineinkommen', icc.netIncome),
    ...own((c) => SOCIAL.has(c)),
    total('steuerbares-einkommen', icc.taxableIncome),
    // The wealth, only when there is some to declare.
    ...(icc.wealth.grossWealth.amount !== 0
      ? [
          ...icc.wealth.items.map((i) => one(i.code, i.person, i, 'wealth')),
          total('aktiven', icc.wealth.grossWealth, 'wealth'),
          total('steuerbares-vermoegen', icc.wealth.taxableWealth, 'wealth'),
        ]
      : []),
  ];
}

/** The line a ledger value goes to on the Solothurn return (the final check's titles). */
const LINE_OF_KEY: Record<string, string> = {
  'salary.base': 'lohn',
  'salary.gross': 'lohn',
  'salary.net': 'lohn',
  'salary.social_contributions': 'lohn',
  'salary.lpp_ordinary': 'lohn',
  'salary.lpp_buyin': 'lohn',
  'pillar3a.paid': 'saeule3a',
  'lpp.buyin': 'bvg-einkauf',
  'replacement.amount': 'ersatz-taggeld',
  'pension.amount': 'rente-ahv',
  'health.premiums': 'versicherung',
  'health.subsidy': 'versicherung',
  'avs.contributions_year': 'selbstaendig',
  'avs.contributions_earlier': 'selbstaendig',
  'avs.family_allowances': 'familienzulagen',
  'debt.interest': 'schuldzinsen',
  'debt.balance': 'schulden',
  'property.rental_value': 'mietwert',
  'property.tax_value': 'liegenschaft',
  'property.upkeep': 'liegenschaft-unterhalt',
  'childcare.costs': 'kinderbetreuung',
  'medical.costs': 'krankheit',
  'donation.amount': 'spenden',
};

export function solothurnLineOf(key: string): string | undefined {
  return LINE_OF_KEY[key];
}

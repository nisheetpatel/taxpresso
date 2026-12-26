// What the dashboard shows about documents (SPEC.md 5.5, 5.8, 10.5 second view, 10.8): one card
// per document with its values, the "Check this" items, and the assessment against what was
// declared. Derived from the workspace on every read; nothing here is stored.
import type { Fact, Owner } from '@taxpresso/ledger';
import { say, type UiLang as Lang } from './lang.js';
import {
  ASSESSMENT_ITEMS_2026,
  assessmentText,
  OBJECTION_2026,
  type DocumentKey2026,
} from '@taxpresso/rules-ge';
import { ENUM_LABELS, fieldsOf, formValue } from './extraction.js';
import { KIND_LABELS } from './kinds.js';
import { isPriorOrProfile } from './prior.js';
import type { Workspace } from './workspace.js';
import { dayIn } from '@taxpresso/rules-ch';

export interface CardValue {
  factId: string;
  key: string;
  person: Owner;
  label: string;
  official?: string;
  box?: string;
  page?: number;
  type: string;
  /** Money in centimes; the page formats it for its language. */
  centimes?: number;
  /** Anything else, in words. */
  text?: string;
  /** As typed into the official form; absent when there is nothing to type. */
  copy?: string;
  status: Fact['status'];
  via?: 'chat' | 'dashboard';
  /** "barcode" for a value read from the document's barcode ("Verified, barcode"). */
  method?: 'barcode';
  /** Which account or loan a value is about, on a document that has several. */
  item?: string;
  entered: boolean;
}

/** On an e-tax statement's card: its totals, then each account's and loan's amounts. */
const STATEMENT_ITEM_KEYS = [
  'accounts.value_chf',
  'accounts.income_a_chf',
  'accounts.income_b_chf',
  'accounts.withholding_swiss_chf',
  'liabilities.balance_chf',
  'liabilities.interest_chf',
];

const YES_NO = {
  en: ['Yes', 'No'],
  fr: ['Oui', 'Non'],
  de: ['Ja', 'Nein'],
  it: ['Sì', 'No'],
} as const;

const enumText = (fact: Fact, lang: Lang) => {
  const text = ENUM_LABELS[fact.key]?.[String(fact.value)];
  return text && say(text, lang);
};

function cardValue(ws: Workspace, fact: Fact, lang: Lang): CardValue {
  const def = ws.keys[fact.key]!;
  const text =
    def.type === 'boolean'
      ? YES_NO[lang][fact.value ? 0 : 1]
      : def.type === 'enum'
        ? (enumText(fact, lang) ?? String(fact.value))
        : def.type === 'date'
          ? dayIn(String(fact.value), lang)
          : def.type === 'money'
            ? undefined
            : String(fact.value);
  const copy = formValue(def, fact.value);
  return {
    factId: fact.id,
    key: fact.key,
    person: fact.person,
    label: say(def.label, lang),
    ...(def.official ? { official: def.official } : {}),
    ...(def.box ? { box: def.box } : {}),
    ...(fact.source.page ? { page: fact.source.page } : {}),
    type: def.type,
    ...(def.type === 'money' && typeof fact.value === 'number' ? { centimes: fact.value } : {}),
    ...(text !== undefined ? { text } : {}),
    ...(copy !== undefined ? { copy } : {}),
    status: fact.status,
    ...(fact.source.via ? { via: fact.source.via } : {}),
    ...(fact.source.method === 'barcode' && fact.status === 'verified'
      ? { method: 'barcode' as const }
      : {}),
    ...(item(ws, fact) ? { item: item(ws, fact)! } : {}),
    entered: ws.isEntered(fact),
  };
}

/** "Compte privé · 00000001" for an account's value; nothing for values about the document. */
function item(ws: Workspace, fact: Fact): string | undefined {
  if (!fact.instance || fact.instance === fact.source.docId) return undefined;
  const group = fact.key.split('.')[0];
  if (group !== 'accounts' && group !== 'liabilities') return undefined;
  const text = (key: string) => {
    const v = ws.ledger.get(key, fact.person, fact.instance)?.value;
    return typeof v === 'string' && v ? v : undefined;
  };
  const name = text(`${group}.name`);
  const number = group === 'accounts' ? text('accounts.number') : undefined;
  return [name, number].filter(Boolean).join(' · ') || fact.instance;
}

/** One card per document that counts, with the values read from it in the form's order. */
export function documentCards(ws: Workspace, lang: Lang) {
  const facts = ws.countedFacts();
  const people = ws.engine.file.people;
  const couple = ws.snapshot().people.length > 1;
  // Last year's declaration has its own card ("Last year"); its answers wait in the questions.
  // This year's declaration PDF is checked, never read for values ("Check before you transmit").
  return ws
    .activeDocuments()
    .filter((doc) => doc.kind !== 'prior_declaration' && doc.kind !== 'official_declaration')
    .map((doc) => {
      const order: readonly string[] = fieldsOf(doc.kind, ws.keys);
      const rank = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length);
      // An e-tax statement also gives every security and the accounts' details: its card keeps
      // to what is typed into the form (its totals, and each account's and loan's amounts); the
      // securities are in the securities list.
      const statement = doc.kind === 'ech0196_statement';
      const values = facts
        .filter((f) => f.source.docId === doc.id && f.key !== 'check.note' && !isPriorOrProfile(f))
        .filter((f) => !statement || order.includes(f.key) || STATEMENT_ITEM_KEYS.includes(f.key))
        .sort(
          (a, b) =>
            rank(a.key) - rank(b.key) ||
            (a.instance ?? '').localeCompare(b.instance ?? '') ||
            STATEMENT_ITEM_KEYS.indexOf(a.key) - STATEMENT_ITEM_KEYS.indexOf(b.key) ||
            a.person.localeCompare(b.person),
        )
        .map((f) => cardValue(ws, f, lang));
      // The assessment is checked, not typed into the declaration: no copy, no "Entered".
      const enterable = doc.kind !== 'tax_assessment';
      return {
        docId: doc.id,
        filename: doc.filename,
        ...(doc.kind ? { kind: doc.kind, kindLabel: say(KIND_LABELS[doc.kind], lang) } : {}),
        ...(doc.kindSource ? { kindSource: doc.kindSource } : {}),
        ...(doc.person ? { person: doc.person } : {}),
        ...(couple && (doc.person === 'p1' || doc.person === 'p2')
          ? { who: say(people[doc.person], lang) }
          : {}),
        ...(doc.taxYear ? { taxYear: doc.taxYear } : {}),
        ...(doc.issuer ? { issuer: doc.issuer } : {}),
        ...(doc.periodFrom && doc.periodTo
          ? { period: { from: dayIn(doc.periodFrom, lang), to: dayIn(doc.periodTo, lang) } }
          : {}),
        read: doc.parse.method !== 'none',
        enterable,
        values,
        toConfirm: values.filter((v) => v.status === 'extracted').length,
        entered: enterable ? values.filter((v) => v.entered).length : 0,
        total: enterable ? values.length : 0,
      };
    })
    .filter((card) => card.values.length > 0 || card.read);
}

/** The "Check this" items, in the page's language. */
export function documentChecks(ws: Workspace, lang: Lang) {
  const names = new Map(ws.documents.map((d) => [d.id, d.filename]));
  return ws.checks().map((c) => ({
    id: c.id,
    rule: c.rule,
    title: say(c.title, lang),
    detail: say(c.detail, lang),
    todo: say(c.todo, lang),
    documents: c.documents.map((id) => ({ id, filename: names.get(id) ?? id })),
    ...(c.source ? { source: c.source } : {}),
    ...(c.resolved ? { resolved: c.resolved } : {}),
  }));
}

const TAX_LABEL = {
  icc: {
    en: 'Cantonal and communal tax (ICC)',
    fr: 'Impôt cantonal et communal (ICC)',
    de: 'Kantons- und Gemeindesteuer (ICC)',
    it: 'Imposta cantonale e comunale (ICC)',
  },
  ifd: {
    en: 'Federal direct tax (IFD)',
    fr: 'Impôt fédéral direct (IFD)',
    de: 'Direkte Bundessteuer (IFD)',
    it: 'Imposta federale diretta (IFD)',
  },
} as const;

/** "Your assessment": assessed against declared, and the deadline to object with its law. */
export function assessmentCards(ws: Workspace, lang: Lang) {
  const names = new Map(ws.documents.map((d) => [d.id, d.filename]));
  const text = assessmentText(OBJECTION_2026.icc.days.value);
  const label = (key: string) => {
    const def = ws.keys[key as DocumentKey2026];
    return {
      label: def ? say(def.label, lang) : key,
      ...(def?.official ? { official: def.official } : {}),
    };
  };
  return ws.assessments().map((a) => ({
    docId: a.docId,
    filename: names.get(a.docId) ?? a.docId,
    taxes: a.taxes.map((t) => say(TAX_LABEL[t], lang)),
    ...(a.notificationDate ? { notificationDate: dayIn(a.notificationDate, lang) } : {}),
    deadlines: a.deadlines.map((d) => ({
      tax: say(TAX_LABEL[d.tax], lang),
      date: dayIn(d.date, lang),
      iso: d.date,
      movedFromWeekend: d.movedFromWeekend,
      law: d.law,
      sources: d.sources,
    })),
    // In the table, an item is named as declared ("Total gross salary"), with the assessment's term.
    items: a.items.map((i) => {
      const declared = ASSESSMENT_ITEMS_2026.find((x) => x.assessed === i.key)?.declared[0];
      const own = label(i.key);
      const named = declared && ws.keys[declared];
      return {
        ...i,
        ...own,
        label: named ? say(named.label, lang) : own.label,
      };
    }),
    totals: a.totals.map((t) => ({ ...t, ...label(t.key) })),
    unconfirmed: a.unconfirmed,
    text: {
      noDate: say(text.noDate!, lang),
      counting: say(text.counting!, lang),
      notAMistake: say(text.notAMistake!, lang),
      never: say(text.never!, lang),
    },
  }));
}

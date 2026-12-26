// Keys for a lump sum from a pension fund or a vested benefits institution (2nd pillar) or from
// pillar 3a (prestation en capital provenant de la prévoyance, Kapitalleistung aus Vorsorge), in
// every canton: who received which (the answer), and what its attestation says (one value per
// document: the instance is the document id). The institution sends you a copy of what it reports
// (ch-na-law-lifd art. 129 al. 1 let. b and al. 2, p. 69). It is taxed apart from the income, the
// year it was received (art. 38 al. 1bis, p. 32): ../capital/in-canton.ts, and Geneva's own engine
// (packages/rules-ge, engine/capital.ts). Each canton gives its form's terms (`capitalKeys`).
import type { DocumentKind, KeyDef, KeyRegistry } from '@taxpresso/ledger';

/** Up to CHF 100 million, in centimes. A sanity bound, not a tax constant. */
const MAX = 100_000_000_00;

export const KEYS_CAPITAL_2026 = {
  'profile.pension_capital': {
    type: 'enum_list',
    values: ['pillar2', 'pillar3a'],
    perPerson: true,
    label: {
      en: 'Pension capital received',
      fr: 'Prestations en capital reçues',
      de: 'Erhaltenes Vorsorgekapital',
      it: 'Capitale di previdenza ricevuto',
    },
    source: 'ch-na-law-lifd art. 22 al. 1 (p. 17)',
  },
  'capital.amount': {
    type: 'money',
    min: 0,
    max: MAX,
    perPerson: true,
    multiple: true,
    label: {
      en: 'Pension capital paid',
      fr: 'Prestation en capital versée',
      de: 'Ausbezahltes Vorsorgekapital',
      it: 'Capitale di previdenza versato',
    },
    source: 'ch-na-law-lifd art. 129 al. 1 let. b and al. 2 (p. 69)',
  },
  'capital.date': {
    type: 'date',
    perPerson: true,
    multiple: true,
    label: {
      en: 'Date it was paid',
      fr: 'Date du versement',
      de: 'Datum der Auszahlung',
      it: 'Data del versamento',
    },
    official: 'date du versement',
    // The tax is for the year the capital was received (acquis).
    source: 'ch-na-law-lifd art. 38 al. 1bis (p. 32)',
  },
  // Why it was paid, as the attestation says: the reasons the law allows a lump sum
  // (ch-na-law-opp3 art. 3; ch-na-law-lpp art. 30c). Leaving Switzerland is taxed at source, and
  // another reason may be taxed otherwise or not at all: not computed.
  'capital.reason': {
    type: 'enum',
    values: ['retirement', 'home', 'self_employment', 'leaving', 'other'],
    perPerson: true,
    multiple: true,
    label: {
      en: 'Why it was paid',
      fr: 'Motif du versement',
      de: 'Grund der Auszahlung',
      it: 'Motivo del versamento',
    },
    official: 'motif du versement',
    source: 'ch-na-law-opp3 art. 3 (p. 2 and 3); ch-na-law-lpp art. 30c (p. 16)',
  },
  // Roughly what someone took out, before its attestation is in: their own figure, an estimate until
  // the document says it (../capital/ledger.ts), as the rough pension. Never filed.
  'plan.capital_pillar2': {
    type: 'money',
    min: 0,
    max: MAX,
    perPerson: true,
    label: {
      en: 'Lump sum from the pension fund, roughly',
      fr: 'Capital de la caisse de pension, environ',
      de: 'Kapital aus der Pensionskasse, ungefähr',
      it: 'Capitale della cassa pensione, più o meno',
    },
  },
  'plan.capital_pillar3a': {
    type: 'money',
    min: 0,
    max: MAX,
    perPerson: true,
    label: {
      en: 'Lump sum from pillar 3a, roughly',
      fr: 'Capital du 3e pilier A, environ',
      de: 'Kapital aus der Säule 3a, ungefähr',
      it: 'Capitale del pilastro 3a, più o meno',
    },
  },
} as const satisfies KeyRegistry;

export type CapitalKey = keyof typeof KEYS_CAPITAL_2026;

/** How a canton's form names them, with its place: an official term and its source. */
export interface CapitalTerms {
  /** The form's words ("Kapitalleistungen aus Vorsorge"). */
  official: string;
  /** The form or its guide, with the page. */
  source: string;
  /** "Date it was paid", as the form heads it ("Auszahlungsdatum"). */
  date?: string;
}

/** The keys with a canton's terms. */
export function capitalKeys(terms: CapitalTerms): KeyRegistry {
  const K: KeyRegistry = KEYS_CAPITAL_2026;
  const own = (key: CapitalKey, official: string): KeyDef => ({
    ...K[key]!,
    official,
    source: `${K[key]!.source}; ${terms.source}`,
  });
  return {
    'profile.pension_capital': own('profile.pension_capital', terms.official),
    'capital.amount': own('capital.amount', terms.official),
    'capital.date': terms.date ? own('capital.date', terms.date) : K['capital.date']!,
    'capital.reason': K['capital.reason']!,
    'plan.capital_pillar2': K['plan.capital_pillar2']!,
    'plan.capital_pillar3a': K['plan.capital_pillar3a']!,
  };
}

/** The values each kind of attestation gives, in every canton. */
export const CAPITAL_FIELDS_2026 = {
  lpp_capital_attestation: ['capital.amount', 'capital.date', 'capital.reason'],
  pillar3a_capital_attestation: ['capital.amount', 'capital.date', 'capital.reason'],
} as const satisfies Partial<Record<DocumentKind, readonly CapitalKey[]>>;

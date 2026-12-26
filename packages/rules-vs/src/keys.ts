// The ledger keys of Valais (SPEC.md section 4): the keys every canton shares (packages/rules-ch,
// keys/), with Valais's own choices where its questions differ, and the answers only Valais asks for
// (data/vs/2026/questionnaire.yaml), as ./canton.ts (ValaisCantonal) reads them: the commune of 31
// December (by its federal number) and the move; who someone not married lives with (the tax cut and
// the modest income deduction, LF art. 32 al. 3); each adult's church, in the few communes that levy
// a church tax; each child's age (the child deduction, 2510, and
// childcare under 14, 2512) and the childcare paid for each child; whether you look after your
// children yourself (2512a); and, with an AVS or AI pension, whether the reference age is reached.
import type { KeyDef, KeyRegistry } from '@taxpresso/ledger';
import {
  DOCUMENT_KEYS_WEALTH_2026,
  KEY_CHECK_NOTE_2026,
  KEYS_ATTESTATIONS_2026,
  KEYS_ECH0196_2026,
  KEYS_HOUSEHOLD_2026,
  KEYS_SALARY_CERTIFICATE_2026,
  KEYS_SECURITIES_2026,
  KEYS_SOURCE_TAX_2026,
  KEYS_WEALTH_2026,
} from '@taxpresso/rules-ch';
import { VS_BUSINESS_KEYS } from './business.js';
import { VS_LUMP_SUM_KEYS } from './capital.js';
import { communesFor } from './communes.js';
import { VS_HOME_KEYS } from './home.js';
import { CHILDREN, CHURCH_TAX, TAX_CUT } from './law.js';
import { vsParamsFor } from './params.js';

/** The 2025 guide: the 2026 one is not published yet. */
const GUIDE = 'vs-2025-guide-declaration';
const LAW = 'vs-2026-law-loi-fiscale';
const guide = (page: number | string, code?: string) =>
  `${GUIDE} p. ${page}${code ? ` (code ${code})` : ''}`;

/** A commune as the questionnaire offers it: the value stored for profile.commune and its name. */
export interface CommuneOption {
  /** The commune's federal number as text ("6266"). */
  slug: string;
  name: string;
}

/** The communes for the questionnaire, in the order of the alphabet. */
export function communeOptions(taxYear: number): CommuneOption[] {
  return communesFor(taxYear)
    .value.map((c) => ({ slug: String(c.bfs), name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

/** The commune of the stored answer ("6266"), by its federal number, or undefined. */
export function communeOfAnswer(taxYear: number, value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  return communeOptions(taxYear).some((o) => o.slug === value) ? Number(value) : undefined;
}

/** The federal numbers of the communes that levy a church tax: the church is asked there only. */
export const churchCommunes = (taxYear: number): string[] =>
  communesFor(taxYear)
    .value.filter((c) => c.catholic)
    .map((c) => String(c.bfs));

/** The two churches recognised in Valais, and neither. */
export const CONFESSIONS = ['catholic', 'reformed', 'none'] as const;

/** Who someone not married lives with, as the tax cut reads it (LF art. 32 al. 3). */
export const LIVING = ['alone', 'partner', 'others'] as const;
export type Living = (typeof LIVING)[number];

/**
 * A child's age at the end of the year: the bands of the child deduction (2510: under 6, 6 to 15,
 * 16 or older) and of childcare (2512: under 14).
 */
export const CHILD_AGES = ['under6', 'from6', 'from14', 'from16'] as const;
export type ChildAge = (typeof CHILD_AGES)[number];

const H = KEYS_HOUSEHOLD_2026;

/** French terms of the return for the values read from the attestations (document cards). */
const ATTESTATION_TERMS: Record<string, [string, string]> = {
  'pillar3a.paid': [
    'Prévoyance individuelle liée (pilier 3a)',
    guide('31 and 32', '2210 and 2220'),
  ],
  'lpp.buyin': ['2e pilier, rachat des années d’assurance', guide(31, '2100')],
  'health.premiums': ['Primes d’assurance vie, maladie et accidents', guide(37, '2560')],
  'health.subsidy': ['Subvention cantonale à l’assurance maladie', guide(37, '2560')],
  'medical.costs': ['Frais de maladie et de guérison', guide(37, '2565')],
  'childcare.costs': ['Frais de garde des enfants', guide(34, '2512')],
  'donation.amount': ['Prestations bénévoles', guide(39, '2570')],
  'debt.interest': ['Intérêts des dettes privées', guide(25, '1720')],
  'debt.balance': ['Dettes privées (annexe 4)', guide(47, '3800')],
  'replacement.amount': ['Indemnités pour perte de gain', guide(15, '720')],
  'pension.amount': ['Rentes et pensions', guide(14, '600 and 610')],
};

const withTerms = (keys: KeyRegistry): KeyRegistry =>
  Object.fromEntries(
    Object.entries(keys).map(([k, def]) => {
      const term = ATTESTATION_TERMS[k];
      return [k, term ? { ...def, official: term[0], source: term[1] } : def];
    }),
  );

/** Valais's own keys for a tax year. */
function own(taxYear: number): KeyRegistry {
  const P = vsParamsFor(taxYear);
  const choice = (def: Omit<KeyDef, 'type'>): KeyDef => ({ type: 'enum', ...def });
  return {
    'profile.commune': choice({
      values: communeOptions(P.taxYear).map((c) => c.slug),
      perPerson: false,
      label: {
        en: 'Commune on 31 December',
        fr: 'Commune de domicile au 31 décembre',
        it: 'Comune al 31 dicembre',
        de: 'Wohngemeinde am 31. Dezember',
      },
      official: 'Commune de domicile',
      source: `${P.communes.source}; ${guide(6)}`,
    }),
    'profile.moved': choice({
      values: ['no', 'within_vs', 'from_other_canton', 'from_abroad', 'leaving_switzerland'],
      perPerson: false,
      label: {
        en: 'Moves in the year',
        fr: 'Déménagements dans l’année',
        it: 'Traslochi nell’anno',
        de: 'Umzüge im Jahr',
      },
      source: guide(6, undefined),
    }),
    'vs.living': choice({
      values: LIVING,
      perPerson: false,
      label: {
        en: 'Who you live with',
        fr: 'Votre ménage',
        it: 'Con chi vivi',
        de: 'Mit wem du lebst',
      },
      official: 'Union libre',
      source: `${TAX_CUT.source}; ${LAW} art. 59 al. 1 (p. 40)`,
    }),
    'vs.church': choice({
      values: CONFESSIONS,
      perPerson: true,
      label: { en: 'Church', fr: 'Confession', it: 'Confessione', de: 'Konfession' },
      official: 'Impôt de culte',
      source: `${CHURCH_TAX.source}; ${P.communes.source}`,
    }),
    'vs.child_age': choice({
      values: CHILD_AGES,
      perPerson: true,
      label: {
        en: 'Age at the end of the year',
        fr: 'Âge à la fin de l’année',
        it: 'Età alla fine dell’anno',
        de: 'Alter Ende Jahr',
      },
      official: 'Enfants à charge (2510), frais de garde (2512)',
      source: `${CHILDREN.source}; ${P.amounts.child.source}; ${guide(34, '2512')}`,
    }),
    'vs.child_care': {
      type: 'money',
      min: 0,
      max: 20_000_000,
      perPerson: true,
      label: {
        en: 'Childcare paid for this child',
        fr: 'Frais de garde payés pour cet enfant',
        it: 'Spese di custodia pagate per questo figlio',
        de: 'Für dieses Kind bezahlte Betreuungskosten',
      },
      official: 'Frais de garde des enfants jusqu’à 14 ans par des tiers',
      source: `${LAW} art. 29 al. 1 let. l (p. 25); ${guide(34, '2512')}`,
    },
    'vs.own_childcare': {
      type: 'boolean',
      perPerson: false,
      label: {
        en: 'You look after your children yourself',
        fr: 'Vous gardez vos enfants vous-même',
        it: 'Custodisci tu i figli',
        de: 'Du betreust deine Kinder selbst',
      },
      official: 'Frais de garde de ses propres enfants jusqu’à 14 ans',
      source: `${LAW} art. 29 al. 1 let. l (p. 25); ${guide(34, '2512a')}`,
    },
    'vs.avs_age': {
      type: 'boolean',
      perPerson: true,
      label: {
        en: 'AVS reference age reached',
        fr: 'Âge de référence AVS atteint',
        it: 'Età di riferimento AVS raggiunta',
        de: 'AHV-Referenzalter erreicht',
      },
      official: 'Âge de référence AVS',
      source: `${LAW} art. 31 al. 1 let. j (p. 28), art. 32 al. 3 let. d (p. 30)`,
    },
    // A lump sum from the 2nd pillar or pillar 3a: its rate goes by the yearly annuity it is worth,
    // which the Federal Tax Administration's table gives by age and sex (./capital.ts).
    'vs.capital_age': {
      type: 'integer',
      perPerson: true,
      min: 0,
      max: 120,
      label: {
        en: 'Age when the pension capital was paid',
        fr: 'Age au versement du capital de prévoyance',
        de: 'Alter bei der Auszahlung der Kapitalleistung',
        it: 'Età al momento del versamento del capitale',
      },
      official: 'Âge',
      source: 'vs-2026-afc-prestations-capital p. 3 (VS)',
    },
    'vs.capital_column': {
      type: 'enum',
      values: ['men', 'women'],
      perPerson: true,
      label: {
        en: 'Column of the annuity table for pension capital',
        fr: 'Colonne de la table des rentes pour le capital de prévoyance',
        de: 'Spalte der Rententabelle für die Kapitalleistung',
        it: 'Colonna della tabella delle rendite per il capitale di previdenza',
      },
      official: 'Hommes, femmes',
      source: 'vs-2026-afc-prestations-capital p. 3 (VS)',
    },
  };
}

/**
 * Every key of a Valais return: the shared household keys (Valais asks the way to work without the
 * length of the trip by public transport, which only Geneva's meal rule needs), its own, then the
 * documents every canton shares, with the return's French terms.
 */
export function vsKeys(taxYear: number): KeyRegistry {
  const y = vsParamsFor(taxYear).taxYear;
  return {
    ...H,
    'profile.commute': {
      ...H['profile.commute'],
      values: H['profile.commute'].values.filter((v) => v !== 'public_transport_long'),
      official: 'Frais de déplacement jusqu’au lieu de travail',
      source: `${guide('27 to 30')}; ch-2026-ifd-instructions-personnes-physiques p. 6`,
    },
    'commute.transit_usable': {
      ...H['commute.transit_usable'],
      values: H['commute.transit_usable'].values.filter((v) => v !== 'yes_long'),
      source: `${guide(27)}; ch-2026-ifd-instructions-personnes-physiques p. 6`,
    },
    ...own(y),
    ...KEYS_SECURITIES_2026,
    ...KEYS_WEALTH_2026,
    ...KEYS_SALARY_CERTIFICATE_2026,
    ...KEYS_SOURCE_TAX_2026,
    ...withTerms(KEYS_ATTESTATIONS_2026),
    ...DOCUMENT_KEYS_WEALTH_2026,
    ...VS_HOME_KEYS,
    ...VS_BUSINESS_KEYS,
    ...VS_LUMP_SUM_KEYS,
    ...KEY_CHECK_NOTE_2026,
    ...KEYS_ECH0196_2026,
  };
}

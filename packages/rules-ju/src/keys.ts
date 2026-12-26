// Jura's ledger keys (SPEC.md section 4): the keys every canton shares (packages/rules-ch, keys/),
// with Jura's own choices where its questions differ, and the answers only Jura asks for
// (data/ju/2026/questionnaire.yaml), as ./canton.ts (JuraCantonal) reads them: the commune of
// 31 December (by its federal number, which the canton's tables give) and the move; each person's
// work rate (form 7, the general costs); whether a parent keeps house alone with their children (the
// family scale, code 610) and whether children who live elsewhere visit (code 600); each child's age
// band (the insurance maximum, code 525, and childcare under 14, code 555) and the childcare paid for
// each child (the limit is per child); each adult's church and, in seven merged communes, the former
// commune whose Catholic rate still applies.
import type { KeyDef, KeyRegistry } from '@taxpresso/ledger';
import {
  DOCUMENT_KEYS_WEALTH_2026,
  KEY_CHECK_NOTE_2026,
  KEYS_ATTESTATIONS_2026,
  KEYS_ECH0196_2026,
  KEYS_HOUSEHOLD_2026,
  KEYS_SALARY_CERTIFICATE_2026,
  KEYS_SOURCE_TAX_2026,
  KEYS_SECURITIES_2026,
  KEYS_WEALTH_2026,
} from '@taxpresso/rules-ch';
import { communesFor } from './communes.js';
import { JU_BUSINESS_KEYS } from './business.js';
import { JU_LUMP_SUM_KEYS } from './capital.js';
import { JU_HOME_KEYS } from './home.js';
import { juParamsFor } from './params.js';

/** The guide: the 2025 one, the 2026 guide is not published yet. "p." is the PDF page. */
const GUIDE = 'ju-2025-guide-general';
const LAW = 'ju-2026-law-li';
const guide = (page: number | string, code?: string) =>
  `${GUIDE} p. ${page}${code ? ` (code ${code})` : ''}`;

/** A commune as the questionnaire offers it: the value stored for profile.commune and its name. */
export interface CommuneOption {
  /** The commune's federal number as text ("6711"): the canton's tables give it. */
  slug: string;
  name: string;
}

/** Jura's communes for the questionnaire, in the official table's order. */
export function communeOptions(taxYear: number): CommuneOption[] {
  return communesFor(taxYear).value.communes.map((c) => ({ slug: String(c.bfs), name: c.name }));
}

/** The commune of the stored answer ("6711"), by its federal number, or undefined. */
export function communeOfAnswer(taxYear: number, value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  return communeOptions(taxYear).some((o) => o.slug === value) ? Number(value) : undefined;
}

/** A former commune inside a merged one, whose Catholic rate still differs. */
export interface PartOption {
  /** The value stored for ju.commune_part: "<BFS>:<the former commune's name in the table>". */
  value: string;
  bfs: number;
  commune: string;
  part: string;
}

/**
 * The former communes inside the merged communes that keep several Catholic rates (the canton's
 * table): asked only there, and only of a Catholic.
 */
export function partOptions(taxYear: number): PartOption[] {
  return communesFor(taxYear).value.communes.flatMap((c) =>
    (c.parts ?? []).map((p) => ({
      value: `${c.bfs}:${p.name}`,
      bfs: c.bfs,
      commune: c.name,
      part: p.name,
    })),
  );
}

/** The former commune of the stored answer, when it lies in this commune; its name. */
export function partOfAnswer(taxYear: number, value: unknown, commune: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const o = partOptions(taxYear).find((x) => x.value === value);
  return o && o.bfs === commune ? o.part : undefined;
}

/** The churches the questionnaire asks about (the two with a church tax), and none. */
export const CONFESSIONS = ['catholic', 'reformed', 'none'] as const;

/**
 * A child's age band at the end of the year, as Jura's deductions read it: under 14 (childcare, code
 * 555), 14 to 18 (the insurance maximum of a child, up to the year they turn 18), 19 to 25 in
 * training at your charge (that of a young adult, code 525), over 25 (not supported).
 */
export const CHILD_AGES = ['under14', 'minor', 'young', 'adult'] as const;
export type ChildAge = (typeof CHILD_AGES)[number];

const H = KEYS_HOUSEHOLD_2026;

/** French terms of the Jura return for the values read from the attestations (document cards). */
const ATTESTATION_TERMS: Record<string, [string, string]> = {
  'pillar3a.paid': ['Prévoyance individuelle liée (pilier 3a)', guide(30, '520')],
  'lpp.buyin': ['Rachats de cotisations au 2e pilier', guide(29, '515')],
  'health.premiums': ['Assurances-maladie et accidents', guide(30, '5250')],
  'health.subsidy': ['Réduction des primes d’assurance-maladie', guide(30, '5252')],
  'medical.costs': ['Frais médicaux, pharmaceutiques et dentaires', guide(33, '580')],
  'childcare.costs': ['Frais de garde des enfants', guide(33, '555')],
  'donation.amount': ['Dons', guide(34, '585')],
  'debt.interest': ['Intérêts passifs privés', guide(32, '530')],
  'debt.balance': ['Dettes privées', guide(41, '800')],
  'replacement.amount': ['Indemnités pour perte de gain', guide(22, '240')],
  'pension.amount': ['Rentes et pensions', guide('21 and 22', '200 to 240')],
};

function juTerms(keys: KeyRegistry): KeyRegistry {
  return Object.fromEntries(
    Object.entries(keys).map(([k, def]) => {
      const term = ATTESTATION_TERMS[k];
      return [k, term ? { ...def, official: term[0], source: term[1] } : def];
    }),
  );
}

/** Jura's own keys for a tax year. */
function juOwn(taxYear: number): KeyRegistry {
  const year = juParamsFor(taxYear).taxYear;
  const table = communesFor(year).source;
  const choice = (def: Omit<KeyDef, 'type'>): KeyDef => ({ type: 'enum', ...def });
  return {
    'profile.commune': choice({
      values: communeOptions(year).map((c) => c.slug),
      perPerson: false,
      label: {
        en: 'Commune on 31 December',
        fr: 'Commune de domicile au 31 décembre',
        it: 'Comune al 31 dicembre',
        de: 'Wohngemeinde am 31. Dezember',
      },
      official: 'Commune de domicile',
      source: `${table}; ${LAW} art. 106 al. 1 (p. 63)`,
    }),
    'profile.moved': choice({
      values: ['no', 'within_ju', 'from_other_canton', 'from_abroad', 'leaving_switzerland'],
      perPerson: false,
      label: {
        en: 'Moves in the year',
        fr: 'Déménagements dans l’année',
        it: 'Traslochi nell’anno',
        de: 'Umzüge im Jahr',
      },
      source: `${LAW} art. 106 (p. 63); ${GUIDE} p. 13`,
    }),
    'ju.work_rate': {
      type: 'integer',
      min: 1,
      max: 100,
      perPerson: true,
      label: {
        en: 'Work rate, in percent of full time',
        fr: 'Taux d’occupation, en pour-cent d’un plein temps',
        it: 'Grado d’occupazione, in percento di un tempo pieno',
        de: 'Beschäftigungsgrad in Prozent',
      },
      official: 'Taux d’occupation',
      source: `${GUIDE} p. 54 (Dépenses professionnelles générales)`,
    },
    'ju.alone': {
      type: 'boolean',
      perPerson: false,
      label: {
        en: 'Keeps a household alone with the children',
        fr: 'Tient seul ménage indépendant avec les enfants',
        it: 'Tiene un’economia domestica da solo con i figli',
        de: 'Führt allein mit den Kindern einen eigenen Haushalt',
      },
      official: 'tenir seul ménage indépendant avec des enfants à charge',
      source: `${LAW} art. 35 al. 1 (p. 25); ${GUIDE} p. 10`,
    },
    'ju.visiting_children': {
      type: 'boolean',
      perPerson: false,
      label: {
        en: 'Your minor children visit you in your own household',
        fr: 'Vos enfants mineurs viennent chez vous (droit d’accueil)',
        it: 'I tuoi figli minorenni vengono da te (diritto di visita)',
        de: 'Deine minderjährigen Kinder besuchen dich zu Hause',
      },
      official: 'Ménage indépendant, sans enfant à charge, avec droit d’accueil',
      source: guide(35, '600'),
    },
    'ju.church': choice({
      values: CONFESSIONS,
      perPerson: true,
      label: { en: 'Church', fr: 'Confession', it: 'Confessione', de: 'Konfession' },
      official: 'Confession',
      source: `${GUIDE} p. 49 (Impôt ecclésiastique); ${table}`,
    }),
    'ju.commune_part': choice({
      values: partOptions(year).map((o) => o.value),
      perPerson: false,
      label: {
        en: 'Part of the commune',
        fr: 'Partie de la commune',
        it: 'Parte del comune',
        de: 'Teil der Gemeinde',
      },
      official: 'ancienne commune',
      source: table,
    }),
    'ju.child_age': choice({
      values: CHILD_AGES,
      perPerson: true,
      label: {
        en: 'Age at the end of the year',
        fr: 'Âge à la fin de l’année',
        it: 'Età alla fine dell’anno',
        de: 'Alter Ende Jahr',
      },
      official: 'Assurances et intérêts de l’épargne (525), frais de garde (555)',
      source: `${guide(30, '525')}; ${guide(33, '555')}`,
    }),
    'ju.child_care': {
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
      official: 'Frais de garde des enfants',
      source: guide(33, '555'),
    },
  };
}

/**
 * Every key of a Jura return: the shared household keys (Jura asks the way to work without
 * the length of the trip by public transport, which only Geneva's meal rule needs), its own, then
 * the documents every canton shares, with the return's French terms.
 */
export function juKeys(taxYear: number): KeyRegistry {
  const y = juParamsFor(taxYear).taxYear;
  return {
    ...H,
    'profile.commute': {
      ...H['profile.commute'],
      values: H['profile.commute'].values.filter((v) => v !== 'public_transport_long'),
      official: 'Frais de déplacement',
      source: `${GUIDE} p. 54 (Frais de déplacement); ch-2026-ifd-instructions-personnes-physiques p. 6`,
    },
    'commute.transit_usable': {
      ...H['commute.transit_usable'],
      values: H['commute.transit_usable'].values.filter((v) => v !== 'yes_long'),
      source: `${GUIDE} p. 54 (Frais de déplacement); ju-na-ordonnance-frais-professionnels art. 7 (p. 2 and 3); ch-2026-ifd-instructions-personnes-physiques p. 6`,
    },
    ...juOwn(y),
    ...KEYS_SECURITIES_2026,
    ...KEYS_WEALTH_2026,
    ...KEYS_SALARY_CERTIFICATE_2026,
    ...KEYS_SOURCE_TAX_2026,
    ...juTerms(KEYS_ATTESTATIONS_2026),
    ...DOCUMENT_KEYS_WEALTH_2026,
    ...JU_HOME_KEYS,
    ...JU_BUSINESS_KEYS,
    ...JU_LUMP_SUM_KEYS,
    ...KEY_CHECK_NOTE_2026,
    ...KEYS_ECH0196_2026,
  };
}

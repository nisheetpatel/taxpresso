// Neuchâtel's ledger keys (SPEC.md section 4): the keys every canton shares (packages/rules-ch,
// keys/), with Neuchâtel's own choices where its questions differ, and the answers only Neuchâtel
// asks for (data/ne/2026/questionnaire.yaml), as ./canton.ts (NeuchatelCantonal) reads them: the
// commune of 31 December (by its federal number, which the canton's table gives) and the move; each
// child's age band (the child deduction, 7.2, and childcare under 14, 6.13) and the childcare paid
// for each child (the limit is per child). No church is asked for: the churches' contribution is
// voluntary (./law.ts, churchContribution).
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
import { NE_BUSINESS_KEYS } from './business.js';
import { NE_LUMP_SUM_KEYS } from './capital.js';
import { NE_HOME_KEYS } from './home.js';
import { communesFor } from './communes.js';
import { neParamsFor } from './params.js';
import type { ChildBand } from './types.js';

/** The guide: the 2025 one for 2026 too, whose amounts the 2026 guide for departures updates. */
const GUIDE = 'ne-2025-guide-instructions-generales-pp';
const LAW = 'ne-na-law-lcdir';
const guide = (page: number | string, line?: string) =>
  `${GUIDE} p. ${page}${line ? ` (chiffre ${line})` : ''}`;

/** A commune as the questionnaire offers it: the value stored for profile.commune and its name. */
export interface CommuneOption {
  /** The commune's federal number as text ("6458"): the canton's table gives it. */
  slug: string;
  name: string;
}

/** Neuchâtel's communes for the questionnaire, in the official table's order. */
export function communeOptions(taxYear: number): CommuneOption[] {
  return communesFor(taxYear).value.map((c) => ({ slug: String(c.bfs), name: c.name }));
}

/** The commune of the stored answer ("6458"), by its federal number, or undefined. */
export function communeOfAnswer(taxYear: number, value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  return communeOptions(taxYear).some((o) => o.slug === value) ? Number(value) : undefined;
}

/**
 * A child's age band on 31 December, as Neuchâtel's deductions read it: 0 to 3, 4 to 13, 14 and over
 * (7.2, three amounts); childcare counts up to 13 (6.13).
 */
export const CHILD_AGES = ['under4', 'under14', 'from14'] as const satisfies readonly ChildBand[];

const H = KEYS_HOUSEHOLD_2026;

/** French terms of the Neuchâtel return for the values read from the attestations (document cards). */
const ATTESTATION_TERMS: Record<string, [string, string]> = {
  'pillar3a.paid': ['Prévoyance individuelle liée (3ème pilier A)', guide(35, '6.1')],
  'lpp.buyin': ['Rachats d’années d’assurance (2ème pilier)', guide(35, '6.1')],
  'health.premiums': ['Primes d’assurances et intérêts des capitaux d’épargne', guide('41', '6.8')],
  'health.subsidy': ['Subsides reçus pour l’assurance-maladie', guide('41', '6.8')],
  'medical.costs': ['Frais médicaux, pharmaceutiques et dentaires', guide(45, '6.17')],
  'childcare.costs': ['Frais de garde', guide(44, '6.13')],
  'donation.amount': ['Versements bénévoles (dons)', guide(46, '6.18')],
  'debt.interest': ['Intérêts passifs (dettes)', guide(36, '6.2')],
  'debt.balance': ['Dettes', guide(36, '6.2')],
  'replacement.amount': [
    'Allocations pour perte de gain, indemnités journalières',
    `${GUIDE} p. 18 (chiffres 1.41 and 1.42)`,
  ],
  'pension.amount': ['Rentes et pensions', `${GUIDE} p. 19 and 20 (chiffres 2.1 to 2.5)`],
};

function neTerms(keys: KeyRegistry): KeyRegistry {
  return Object.fromEntries(
    Object.entries(keys).map(([k, def]) => {
      const term = ATTESTATION_TERMS[k];
      return [k, term ? { ...def, official: term[0], source: term[1] } : def];
    }),
  );
}

/** Neuchâtel's own keys for a tax year. */
function neOwn(taxYear: number): KeyRegistry {
  const year = neParamsFor(taxYear).taxYear;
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
      source: `${table}; ${guide(10)}`,
    }),
    'profile.moved': choice({
      values: ['no', 'within_ne', 'from_other_canton', 'from_abroad', 'leaving_switzerland'],
      perPerson: false,
      label: {
        en: 'Moves in the year',
        fr: 'Déménagements dans l’année',
        it: 'Traslochi nell’anno',
        de: 'Umzüge im Jahr',
      },
      source: guide(10),
    }),
    'ne.child_age': choice({
      values: CHILD_AGES,
      perPerson: true,
      label: {
        en: 'Age on 31 December',
        fr: 'Âge révolu au 31 décembre',
        it: 'Età al 31 dicembre',
        de: 'Alter am 31. Dezember',
      },
      official: 'Déduction pour enfants (7.2), frais de garde (6.13)',
      source: `${guide(47, '7.2')}; ${guide(44, '6.13')}; ${LAW} art. 39d al. 1 and 2 (p. 24)`,
    }),
    'ne.child_care': {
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
      official: 'Frais de garde (annexe 9)',
      source: guide(44, '6.13'),
    },
  };
}

/**
 * Every key of a Neuchâtel return: the shared household keys (Neuchâtel asks the way to work without
 * the length of the trip by public transport, which only Geneva's meal rule needs), its own, then
 * the documents every canton shares, with the return's French terms.
 */
export function neKeys(taxYear: number): KeyRegistry {
  const y = neParamsFor(taxYear).taxYear;
  return {
    ...H,
    'profile.commute': {
      ...H['profile.commute'],
      values: H['profile.commute'].values.filter((v) => v !== 'public_transport_long'),
      official: 'Frais de déplacements professionnels',
      source: `${guide(37, '6.4')}; ch-2026-ifd-instructions-personnes-physiques p. 6`,
    },
    'commute.transit_usable': {
      ...H['commute.transit_usable'],
      values: H['commute.transit_usable'].values.filter((v) => v !== 'yes_long'),
      source: `${guide(37, '6.4')}; ne-na-law-relcdir art. 27 (p. 6); ch-2026-ifd-instructions-personnes-physiques p. 6`,
    },
    ...neOwn(y),
    ...KEYS_SECURITIES_2026,
    ...KEYS_WEALTH_2026,
    ...KEYS_SALARY_CERTIFICATE_2026,
    ...KEYS_SOURCE_TAX_2026,
    ...neTerms(KEYS_ATTESTATIONS_2026),
    ...DOCUMENT_KEYS_WEALTH_2026,
    ...NE_HOME_KEYS,
    ...NE_BUSINESS_KEYS,
    ...NE_LUMP_SUM_KEYS,
    ...KEY_CHECK_NOTE_2026,
    ...KEYS_ECH0196_2026,
  };
}

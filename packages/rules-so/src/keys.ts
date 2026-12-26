// Solothurn's ledger keys (SPEC.md section 4): the keys every canton shares (packages/rules-ch, keys/),
// with Solothurn's own choices where its questions differ, and the answers only Solothurn asks for
// (data/so/2026/questionnaire.yaml), as ./canton.ts (SolothurnCantonal) reads them: the commune of
// 31 December (by its federal number) and the move; each adult's church, and that of a child under
// 16 (the church tax is shared by the family's churches, StG § 249); each child's age band; who
// mainly bears a shared child's upkeep; the childcare paid for each child (the limit is per child);
// and, for a widowed person, whether the spouse died in one of the two years before.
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
import { SO_BUSINESS_KEYS } from './business.js';
import { SO_LUMP_SUM_KEYS } from './capital.js';
import { communesFor, type Confession } from './communes.js';
import { SO_HOME_KEYS } from './home.js';
import { soParamsFor } from './params.js';
import type { ChildAge } from './types.js';

const LAW = 'so-2026-law-steuergesetz';
const VV = 'so-2026-law-vollzugsverordnung';
const NR13 = 'so-2026-law-steuerverordnung-13-berufskosten';
const law = (article: string, page: number | string) => `${LAW} § ${article} (p. ${page})`;

/** A commune as the questionnaire offers it: the value stored for profile.commune and its name. */
export interface CommuneOption {
  /** The commune's federal number as text ("2601"). */
  slug: string;
  name: string;
}

/** Solothurn's communes for the questionnaire, by name. */
export function communeOptions(taxYear: number): CommuneOption[] {
  return communesFor(taxYear).value.map((c) => ({ slug: String(c.bfs), name: c.name }));
}

/** The commune of the stored answer ("2601"), by its federal number, or undefined. */
export function communeOfAnswer(taxYear: number, value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  return communeOptions(taxYear).some((o) => o.slug === value) ? Number(value) : undefined;
}

/** The churches that levy a tax (StG § 249 Abs. 1), or none. */
export const CONFESSIONS = [
  'reformed',
  'catholic',
  'christ_catholic',
  'none',
] as const satisfies readonly Confession[];

/** A child's age at the end of the year: 14 for childcare, 16 for the church, 18 for the deduction. */
export const CHILD_AGES = [
  'under14',
  'under16',
  'under18',
  'adult',
] as const satisfies readonly ChildAge[];

const H = KEYS_HOUSEHOLD_2026;

/** German terms of the law for the values read from the attestations (document cards). */
const ATTESTATION_TERMS: Record<string, [string, string]> = {
  'pillar3a.paid': [
    'Beiträge an die gebundene Selbstvorsorge (Säule 3a)',
    law('41 Abs. 1 Bst. i', 21),
  ],
  'lpp.buyin': ['Einkauf in die berufliche Vorsorge', law('41 Abs. 1 Bst. h', 21)],
  'health.premiums': [
    'Versicherungsprämien und Zinsen von Sparkapitalien',
    law('41 Abs. 2 and 3', 22),
  ],
  'health.subsidy': ['Prämienverbilligung', law('41 Abs. 2 and 3', 22)],
  'medical.costs': ['Krankheits- und Unfallkosten', law('41 Abs. 1 Bst. k', 21)],
  'childcare.costs': ['Kosten für die Drittbetreuung von Kindern', law('41 Abs. 1 Bst. d', 21)],
  'donation.amount': [
    'Freiwillige Leistungen an gemeinnützige Institutionen',
    law('41 Abs. 1 Bst. l', 22),
  ],
  'debt.interest': ['Private Schuldzinsen', law('41 Abs. 1 Bst. a', 21)],
  'debt.balance': ['Schulden', law('70', 33)],
  'replacement.amount': ['Taggelder und Erwerbsersatz', law('31 Bst. a', 16)],
  'pension.amount': ['Renten', law('29 and 30', '15 and 16')],
};

function soTerms(keys: KeyRegistry): KeyRegistry {
  return Object.fromEntries(
    Object.entries(keys).map(([k, def]) => {
      const term = ATTESTATION_TERMS[k];
      return [k, term ? { ...def, official: term[0], source: term[1] } : def];
    }),
  );
}

/** Solothurn's own keys for a tax year. */
function soOwn(taxYear: number): KeyRegistry {
  const y = soParamsFor(taxYear).taxYear;
  const choice = (def: Omit<KeyDef, 'type'>): KeyDef => ({ type: 'enum', ...def });
  const CHURCH = law('249', 93);
  return {
    'profile.commune': choice({
      values: communeOptions(y).map((c) => c.slug),
      perPerson: false,
      label: {
        en: 'Commune on 31 December',
        fr: 'Commune de domicile au 31 décembre',
        it: 'Comune al 31 dicembre',
        de: 'Wohngemeinde am 31. Dezember',
      },
      official: 'Gemeinde',
      source: `${communesFor(y).source}; ${law('146 Abs. 1', 63)}, § 253 (p. 95)`,
    }),
    'profile.moved': choice({
      values: ['no', 'within_so', 'from_other_canton', 'from_abroad', 'leaving_switzerland'],
      perPerson: false,
      label: {
        en: 'Moves in the year',
        fr: 'Déménagements dans l’année',
        it: 'Traslochi nell’anno',
        de: 'Umzüge im Jahr',
      },
      source: `${law('13', 5)}, § 249bis (p. 94); ${VV} § 38 to 40 (p. 9)`,
    }),
    'so.church': choice({
      values: [...CONFESSIONS],
      perPerson: true,
      label: { en: 'Church', fr: 'Église', it: 'Chiesa', de: 'Konfession' },
      official: 'Konfession',
      source: CHURCH,
    }),
    'so.child_church': choice({
      values: [...CONFESSIONS],
      perPerson: true,
      label: {
        en: 'Child’s church',
        fr: 'Église de l’enfant',
        it: 'Chiesa del figlio',
        de: 'Konfession des Kindes',
      },
      official: 'Konfession',
      source: CHURCH,
    }),
    'so.child_age': choice({
      values: [...CHILD_AGES],
      perPerson: true,
      label: {
        en: 'Child’s age at the end of the year',
        fr: 'Âge de l’enfant à la fin de l’année',
        it: 'Età del figlio a fine anno',
        de: 'Alter des Kindes am Ende des Jahres',
      },
      official: 'Alter des Kindes',
      source: `${law('41 Abs. 1 Bst. d', 21)}, § 43 Abs. 1 Bst. a (p. 23), § 249 Abs. 3 (p. 93)`,
    }),
    'so.main_upkeep': {
      type: 'boolean',
      perPerson: false,
      label: {
        en: 'Mainly bears the upkeep of the children in shared custody',
        fr: 'Assume l’essentiel de l’entretien des enfants en garde partagée',
        it: 'Provvede in prevalenza al mantenimento dei figli in custodia condivisa',
        de: 'Bestreitet den Unterhalt der Kinder in gemeinsamer Sorge zur Hauptsache',
      },
      official: 'Unterhalt zur Hauptsache bestreiten',
      source: `${law('44 Abs. 2 Bst. b', 24)}, § 43 Abs. 1 Bst. a (p. 23)`,
    },
    'so.widowed_recent': {
      type: 'boolean',
      perPerson: false,
      label: {
        en: `Spouse died in ${y - 2} or ${y - 1}`,
        fr: `Conjoint décédé en ${y - 2} ou ${y - 1}`,
        it: `Coniuge morto nel ${y - 2} o ${y - 1}`,
        de: `Ehegatte ${y - 2} oder ${y - 1} gestorben`,
      },
      official: 'Verwitwete Personen',
      source: law('44 Abs. 2 Bst. c', 24),
    },
    'so.child_care': {
      type: 'money',
      perPerson: true,
      label: {
        en: 'Childcare paid for this child',
        fr: 'Frais de garde payés pour cet enfant',
        it: 'Spese di custodia pagate per questo figlio',
        de: 'Für dieses Kind bezahlte Betreuungskosten',
      },
      official: 'Kosten für die Drittbetreuung von Kindern',
      source: law('41 Abs. 1 Bst. d', 21),
    },
  };
}

/**
 * Every key of a Solothurn return: the shared household keys (Solothurn asks the way to work without
 * the length of the trip by public transport, which only Geneva's meal rule needs), its own, then
 * the documents every canton shares, with the law's German terms.
 */
export function soKeys(taxYear: number): KeyRegistry {
  const y = soParamsFor(taxYear).taxYear;
  const TRAVEL = `${NR13} § 3 (p. 2); ch-2026-ifd-instructions-personnes-physiques p. 6`;
  return {
    ...H,
    'profile.commute': {
      ...H['profile.commute'],
      values: H['profile.commute'].values.filter((v) => v !== 'public_transport_long'),
      official: 'Fahrkosten zwischen Wohn- und Arbeitsstätte',
      source: TRAVEL,
    },
    'commute.transit_usable': {
      ...H['commute.transit_usable'],
      values: H['commute.transit_usable'].values.filter((v) => v !== 'yes_long'),
      source: TRAVEL,
    },
    ...soOwn(y),
    ...KEYS_SECURITIES_2026,
    ...KEYS_WEALTH_2026,
    ...KEYS_SALARY_CERTIFICATE_2026,
    ...KEYS_SOURCE_TAX_2026,
    ...soTerms(KEYS_ATTESTATIONS_2026),
    ...DOCUMENT_KEYS_WEALTH_2026,
    ...SO_HOME_KEYS,
    ...SO_BUSINESS_KEYS,
    ...SO_LUMP_SUM_KEYS,
    ...KEY_CHECK_NOTE_2026,
    ...KEYS_ECH0196_2026,
  };
}

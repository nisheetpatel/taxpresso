// Thurgau's ledger keys (SPEC.md section 4): the keys every canton shares (packages/rules-ch, keys/),
// with Thurgau's own choices where its questions differ, and the answers only Thurgau asks for
// (data/tg/2026/questionnaire.yaml), as ./canton.ts (ThurgauCantonal) reads them: the commune of 31
// December (by its federal number), the move, each child's age and training (the child deduction),
// the childcare paid for each child, who counts the children in shared custody without child support,
// each adult's church, and, with a pension, whether the AHV age is reached or the person can't work.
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
import { communesFor } from './communes.js';
import { TG_BUSINESS_KEYS } from './business.js';
import { TG_LUMP_SUM_KEYS } from './capital.js';
import { TG_HOME_KEYS } from './home.js';
import { childcareRule, childRule, churchRule, communeAtYearEnd, sharedCustody } from './law.js';
import { tgParamsFor } from './params.js';
import type { ChildBand, SharedCare } from './types.js';

const LAW = 'tg-na-law-steuergesetz';
const BKV = 'tg-na-law-berufskostenverordnung';
const FED = 'ch-2026-ifd-instructions-personnes-physiques';

/** A commune as the questionnaire offers it: the value stored for profile.commune and its name. */
export interface CommuneOption {
  /** The commune's federal number as text ("4566"). */
  slug: string;
  name: string;
}

/** Thurgau's 80 political communes for the questionnaire, in the order of the alphabet. */
export function communeOptions(taxYear: number): CommuneOption[] {
  return communesFor(taxYear)
    .value.map((c) => ({ slug: String(c.bfs), name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** The commune of the stored answer ("4566"), by its federal number, or undefined. */
export function communeOfAnswer(taxYear: number, value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  return communeOptions(taxYear).some((o) => o.slug === value) ? Number(value) : undefined;
}

/** The two churches that levy a tax in Thurgau, and neither. */
export const CONFESSIONS = ['reformed', 'catholic', 'none'] as const;

/** A child's age and training on 31 December (./types.ts, ChildBand). */
export const CHILD_BANDS = [
  'under16',
  'minor',
  'minor_training',
  'training',
  'training_20',
  'adult_26',
] as const satisfies readonly ChildBand[];

/** Shared custody without child support: who counts the children (./types.ts, SharedCare). */
export const SHARED_CARE = [
  'apart_more',
  'apart_less',
  'together_more',
  'together_less',
] as const satisfies readonly SharedCare[];

const H = KEYS_HOUSEHOLD_2026;

/** Official terms for the values read from the attestations (document cards), with their sources. */
const ATTESTATION_TERMS: Record<string, [string, string]> = {
  'pillar3a.paid': [
    'Beiträge an die gebundene Selbstvorsorge (Säule 3a)',
    `${LAW} § 34 Abs. 1 Ziff. 7 (p. 18); tg-na-stp-34-15-saeule-3a`,
  ],
  'lpp.buyin': [
    'Einkauf in die berufliche Vorsorge (2. Säule)',
    `${LAW} § 34 Abs. 1 Ziff. 6 (p. 18); tg-na-stp-34-13-saeulen-1-und-2`,
  ],
  'health.premiums': [
    'Versicherungsprämien',
    `${LAW} § 34 Abs. 1 Ziff. 9 (p. 18); tg-na-stp-34-19-versicherungspraemien`,
  ],
  'medical.costs': [
    'Krankheits- und Unfallkosten',
    `${LAW} § 34 Abs. 1 Ziff. 10 (p. 19); tg-na-stp-34-20-krankheitskosten`,
  ],
  'childcare.costs': [
    'Kosten für die Drittbetreuung von Kindern',
    `${LAW} § 34 Abs. 1 Ziff. 13 (p. 19); tg-na-stp-34-24-drittbetreuung`,
  ],
  'donation.amount': [
    'Freiwillige Zuwendungen',
    `${LAW} § 34 Abs. 1 Ziff. 11 (p. 19); tg-na-stp-34-23-zuwendungen`,
  ],
  'debt.interest': [
    'Private Schuldzinsen',
    `${LAW} § 34 Abs. 1 Ziff. 3 (p. 18); tg-na-stp-34-7-schuldzinsen`,
  ],
  'debt.balance': ['Schulden', `${LAW} § 49 (p. 25); tg-na-stp-49-1-schulden`],
  'replacement.amount': ['Ersatzeinkünfte', 'tg-na-stp-25-1-uebrige-einkuenfte'],
  'pension.amount': [
    'Renten und Pensionen',
    `${LAW} § 24 (p. 14); tg-na-stp-24-1-ahv-iv; tg-na-stp-24-2-berufliche-vorsorge`,
  ],
};

const withTerms = (keys: KeyRegistry): KeyRegistry =>
  Object.fromEntries(
    Object.entries(keys).map(([k, def]) => {
      const term = ATTESTATION_TERMS[k];
      return [k, term ? { ...def, official: term[0], source: term[1] } : def];
    }),
  );

/** Thurgau's own keys for a tax year. */
function own(taxYear: number): KeyRegistry {
  const P = tgParamsFor(taxYear);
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
      official: 'Politische Gemeinde',
      source: `${P.communes.source}; ${communeAtYearEnd.source}`,
    }),
    'profile.moved': choice({
      values: ['no', 'within_tg', 'from_other_canton', 'from_abroad', 'leaving_switzerland'],
      perPerson: false,
      label: {
        en: 'Moves in the year',
        fr: 'Déménagements dans l’année',
        it: 'Traslochi nell’anno',
        de: 'Umzüge im Jahr',
      },
      source: communeAtYearEnd.source,
    }),
    'tg.child_band': choice({
      values: CHILD_BANDS,
      perPerson: true,
      label: {
        en: 'Age and training on 31 December',
        fr: 'Âge et formation au 31 décembre',
        it: 'Età e formazione al 31 dicembre',
        de: 'Alter und Ausbildung am 31. Dezember',
      },
      official: 'Kinderabzug',
      source: `${childRule.source}; ${P.amounts.child.source}`,
    }),
    'tg.child_care': {
      type: 'money',
      min: 0,
      max: 20_000_000,
      perPerson: true,
      label: {
        en: 'Childcare paid for this child',
        fr: 'Frais de garde payés pour cet enfant',
        it: 'Spese di custodia pagate per questo figlio',
        de: 'Für dieses Kind bezahlte Kinderbetreuungskosten',
      },
      official: 'Kosten für die Drittbetreuung von Kindern',
      source: childcareRule.source,
    },
    'tg.shared_children': choice({
      values: SHARED_CARE,
      perPerson: false,
      label: {
        en: 'Shared custody without child support',
        fr: 'Garde partagée sans contribution d’entretien',
        it: 'Custodia condivisa senza alimenti',
        de: 'Geteilte Obhut ohne Unterhaltsbeiträge',
      },
      official: 'Kinderabzug bei gemeinsamer elterlicher Sorge',
      source: sharedCustody.source,
    }),
    'tg.church': choice({
      values: CONFESSIONS,
      perPerson: true,
      label: { en: 'Church', fr: 'Confession', it: 'Confessione', de: 'Konfession' },
      official: 'Konfession',
      source: churchRule.source,
    }),
    'tg.old_age': {
      type: 'boolean',
      perPerson: true,
      label: {
        en: 'At the AHV age, or unable to work',
        fr: 'À l’âge de l’AVS, ou dans l’incapacité de travailler',
        it: 'In età AVS, o inabile al lavoro',
        de: 'Im AHV-Alter oder erwerbsunfähig',
      },
      official: 'Abzug für Steuerpflichtige ab dem AHV-Alter und für Erwerbsunfähige',
      source: `${LAW} § 36 Abs. 2 Ziff. 3 (p. 20); tg-na-stp-36-4-ahv-alter`,
    },
  };
}

/**
 * Every key of a Thurgau return: the shared household keys (Thurgau asks the way to work without the
 * length of the trip by public transport, which only Geneva's meal rule needs), its own, then the
 * documents every canton shares, with the official terms.
 */
export function tgKeys(taxYear: number): KeyRegistry {
  const y = tgParamsFor(taxYear).taxYear;
  return {
    ...H,
    'profile.commute': {
      ...H['profile.commute'],
      values: H['profile.commute'].values.filter((v) => v !== 'public_transport_long'),
      official: 'Fahrkosten',
      source: `${BKV} § 1 (p. 1); tg-na-stp-29-2-fahrkosten; ${FED} p. 6`,
    },
    'commute.transit_usable': {
      ...H['commute.transit_usable'],
      values: H['commute.transit_usable'].values.filter((v) => v !== 'yes_long'),
      source: `${BKV} § 1 (p. 1); tg-na-stp-29-3-auto; ${FED} p. 6`,
    },
    ...own(y),
    ...KEYS_SECURITIES_2026,
    ...KEYS_WEALTH_2026,
    ...KEYS_SALARY_CERTIFICATE_2026,
    ...KEYS_SOURCE_TAX_2026,
    ...withTerms(KEYS_ATTESTATIONS_2026),
    ...DOCUMENT_KEYS_WEALTH_2026,
    ...TG_HOME_KEYS,
    ...TG_BUSINESS_KEYS,
    ...TG_LUMP_SUM_KEYS,
    ...KEY_CHECK_NOTE_2026,
    ...KEYS_ECH0196_2026,
  };
}

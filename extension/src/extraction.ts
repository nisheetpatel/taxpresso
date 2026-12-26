// Values Claude reads from a document and proposes (SPEC.md section 5.5), checked here before they
// reach the ledger. Everything is deterministic: money and dates are parsed from the text Claude
// read, never guessed, and anything that doesn't fit is refused with a reason Claude can act on.
import {
  DOCUMENT_KINDS,
  formatMoneyPlain,
  invalidValue,
  parseDate,
  parseMoney,
  type DocumentKind,
  type FactValue,
  type KeyDef,
  type KeyRegistry,
} from '@taxpresso/ledger';
import { BUSINESS_DOCUMENT_FIELDS_2026, KEYS_HOME_2026 } from '@taxpresso/rules-ch';
import { documentFields, DOCUMENT_KEYS_2026 } from '@taxpresso/rules-ge';
import { KIND_LABELS } from './kinds.js';

export class ExtractionError extends Error {}

/**
 * Keys Claude may propose from a document, and the user may confirm or correct: Geneva's, and what
 * only another canton's papers print (a rental value for the federal tax, the family allowances of
 * the self-employed).
 */
export const DOCUMENT_VALUE_KEYS = [
  ...new Set([
    ...Object.keys(DOCUMENT_KEYS_2026),
    ...Object.keys(KEYS_HOME_2026).filter((k) => k.startsWith('property.')),
    ...Object.values(BUSINESS_DOCUMENT_FIELDS_2026).flat(),
  ]),
].filter((k) => k !== 'check.note') as [string, ...string[]];

export interface ProposedValue {
  key: string;
  value: string | number | boolean;
  page: number;
  box?: string | undefined;
  person?: 'p1' | 'p2' | undefined;
}

export interface ProposedDetails {
  kind?: DocumentKind | undefined;
  person?: 'p1' | 'p2' | 'household' | undefined;
  taxYear?: number | undefined;
  periodFrom?: string | undefined;
  periodTo?: string | undefined;
  issuer?: string | undefined;
}

/** "8." or " 8 " -> "8"; "Ch. 13.2.1" -> "13.2.1"; "lettre E" -> "E". */
export function normalizeBox(box: string): string {
  return box
    .trim()
    .replace(/^(?:ch(?:iffre)?\.?|box|case|lettre|letter|n[o°]\.?)\s*/i, '')
    .replace(/\.$/, '')
    .toUpperCase();
}

/**
 * Turns what Claude read (or the user typed) into the ledger value for `def`. Money must be text
 * exactly as printed: a JSON number could already have lost a centime to floating point.
 */
export function coerceValue(key: string, def: KeyDef, raw: unknown): FactValue {
  let value: FactValue;
  switch (def.type) {
    case 'money': {
      if (typeof raw !== 'string') {
        throw new ExtractionError(
          `${key}: give money as text, exactly as printed, e.g. "12'345.60" (not a number).`,
        );
      }
      const parsed = parseMoney(raw);
      if (!parsed.ok) throw new ExtractionError(`${key}: ${parsed.reason}.`);
      value = parsed.value;
      break;
    }
    case 'date': {
      const parsed = parseDate(String(raw));
      if (!parsed.ok) throw new ExtractionError(`${key}: ${parsed.reason}.`);
      value = parsed.value;
      break;
    }
    case 'boolean':
      if (typeof raw === 'boolean') value = raw;
      else if (raw === 'true' || raw === 'false') value = raw === 'true';
      else throw new ExtractionError(`${key}: expected true or false.`);
      break;
    case 'integer': {
      const n = typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw) : raw;
      if (typeof n !== 'number') throw new ExtractionError(`${key}: expected a whole number.`);
      value = n;
      break;
    }
    case 'enum':
    case 'string':
      if (typeof raw !== 'string') throw new ExtractionError(`${key}: expected text.`);
      value = raw.trim();
      break;
    default:
      throw new ExtractionError(`${key} can't be set this way.`);
  }
  const problem = invalidValue(def, value);
  if (problem) throw new ExtractionError(`${key}: ${problem}.`);
  return value;
}

/** The value as typed into the official form, or undefined when there is nothing to type. */
export function formValue(def: KeyDef, value: FactValue): string | undefined {
  if (def.type === 'money' && typeof value === 'number') return formatMoneyPlain(value);
  if (def.type === 'date' && typeof value === 'string') {
    const [y, m, d] = value.split('-');
    return `${d}.${m}.${y}`;
  }
  if (def.type === 'integer' && typeof value === 'number') return String(value);
  if (def.type === 'string' && typeof value === 'string') return value;
  return undefined;
}

/** Labels for the choices of enum keys read from documents, for people (not for the form). */
export const ENUM_LABELS: Record<
  string,
  Record<string, { en: string; fr: string; de: string; it: string }>
> = {
  'replacement.type': {
    unemployment: {
      en: 'Unemployment',
      fr: 'Chômage',
      de: 'Arbeitslosigkeit',
      it: 'Disoccupazione',
    },
    apg_service: {
      en: 'APG (military or civil service)',
      fr: 'APG (service militaire ou civil)',
      de: 'EO (Militär- oder Zivildienst)',
      it: 'IPG (servizio militare o civile)',
    },
    maternity_paternity: {
      en: 'Maternity or paternity',
      fr: 'Maternité ou paternité',
      de: 'Mutterschaft oder Vaterschaft',
      it: 'Maternità o paternità',
    },
    sickness_accident: {
      en: 'Sickness or accident',
      fr: 'Maladie ou accident',
      de: 'Krankheit oder Unfall',
      it: 'Malattia o infortunio',
    },
    disability: { en: 'Disability', fr: 'Invalidité', de: 'Invalidität', it: 'Invalidità' },
    other: { en: 'Other', fr: 'Autre', de: 'Anderes', it: 'Altro' },
  },
  'pension.type': {
    avs_ai: { en: 'AVS/AI pension', fr: 'Rente AVS/AI', de: 'AHV/IV-Rente', it: 'Rendita AVS/AI' },
    occupational: {
      en: 'Pension fund (2nd pillar)',
      fr: 'Prévoyance professionnelle (2e pilier)',
      de: 'Pensionskasse (2. Säule)',
      it: 'Cassa pensione (2° pilastro)',
    },
    other: { en: 'Other pension', fr: 'Autre rente', de: 'Andere Rente', it: 'Altra rendita' },
  },
  'securities.income_kind': {
    dividend: { en: 'Dividends', fr: 'Dividendes', de: 'Dividenden', it: 'Dividendi' },
    interest: { en: 'Interest', fr: 'Intérêts', de: 'Zinsen', it: 'Interessi' },
    mixed: {
      en: 'Dividends and other income',
      fr: 'Dividendes et autres rendements',
      de: 'Dividenden und andere Erträge',
      it: 'Dividendi e altri redditi',
    },
  },
  'assessment.tax': {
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
    icc_ifd: {
      en: 'Both (ICC and IFD)',
      fr: 'Les deux (ICC et IFD)',
      de: 'Beide (ICC und IFD)',
      it: 'Entrambe (ICC e IFD)',
    },
  },
  'capital.reason': {
    retirement: { en: 'Retirement', fr: 'Retraite', de: 'Pensionierung', it: 'Pensionamento' },
    home: {
      en: 'Buying or paying off your own home',
      fr: 'Encouragement à la propriété du logement',
      de: 'Kauf oder Amortisation von selbstbewohntem Wohneigentum',
      it: 'Acquisto o ammortamento della tua abitazione',
    },
    self_employment: {
      en: 'Starting out self-employed',
      fr: 'Début d’une activité lucrative indépendante',
      de: 'Aufnahme einer selbständigen Erwerbstätigkeit',
      it: 'Avvio di un’attività indipendente',
    },
    leaving: {
      en: 'Leaving Switzerland',
      fr: 'Départ définitif de la Suisse',
      de: 'Wegzug aus der Schweiz',
      it: 'Partenza dalla Svizzera',
    },
    other: {
      en: 'Another reason',
      fr: 'Autre motif',
      de: 'Ein anderer Grund',
      it: 'Un altro motivo',
    },
  },
};

const FEDERAL_RENTAL = 'property.rental_value_federal';
const LAND = 'property.land_value';
const ALLOWANCES = 'avs.family_allowances';

/**
 * The values a document of this kind gives, in the form's order: Geneva's list, and what some
 * cantons' papers print beside it (their keys say so): the land's value apart from the building's,
 * the federal rental value beside the canton's, and the family allowances the AVS fund paid a
 * self-employed person directly.
 */
export function fieldsOf(kind: DocumentKind | undefined, keys: KeyRegistry): readonly string[] {
  return documentFields(kind).flatMap((k) => [
    ...(k === 'property.tax_value' && LAND in keys ? [LAND] : []),
    k,
    ...(k === 'property.rental_value' && FEDERAL_RENTAL in keys ? [FEDERAL_RENTAL] : []),
    ...(k === 'avs.contributions_earlier' && ALLOWANCES in keys ? [ALLOWANCES] : []),
  ]);
}

/** What Claude should look for on a document of this kind, for get_document_for_review. */
export function fieldsGuide(kind: DocumentKind | undefined, keys: KeyRegistry): string {
  const fields = fieldsOf(kind, keys);
  if (!kind || fields.length === 0) {
    const kinds = DOCUMENT_KINDS.filter((k) => documentFields(k).length > 0).join(', ');
    return kind
      ? `This kind of document (${KIND_LABELS[kind].en}) gives no values yet: propose only its details.`
      : `Kind not known yet: say what it is (document.kind). Kinds with values: ${kinds}; anything else: other.`;
  }
  const lines = fields.map((key) => {
    const def = keys[key]!;
    const box = def.box ? `box ${def.box}, ` : '';
    const choices = def.type === 'enum' ? ` (one of: ${def.values?.join(', ')})` : '';
    const type = def.type === 'money' ? 'amount as printed' : def.type;
    return `- ${key}: ${box}${def.official ?? def.label.fr} (${def.label.en}); ${type}${choices}`;
  });
  return [`Values to look for on a ${KIND_LABELS[kind].en.toLowerCase()}:`, ...lines].join('\n');
}

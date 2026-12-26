// Keys for values read from documents (SPEC.md sections 5.3, 5.5 and 10.8). They repeat, one value
// per document: the instance is the document id. Box numbers and labels come from the official
// documents, never from memory:
// - salary certificate (Formulaire 11): its boxes are the same in every canton, so they are in
//   packages/rules-ch (keys/salary-certificate.ts); std-lohnausweis-wegleitung-2026-fr here too;
// - Geneva terms: ge-2025-guide-declaration-pp (the 2025 guide; the 2026 guide is published in
//   January 2027 and re-opens every label that cites it);
// - the assessment and the objection: ge-na-law-lpfisc and ch-na-law-lifd.
import type { DocumentKind, KeyDef, KeyRegistry } from '@taxpresso/ledger';
import {
  ATTESTATION_FIELDS_2026,
  DOCUMENT_FIELDS_WEALTH_2026,
  DOCUMENT_KEYS_WEALTH_2026,
  KEY_CHECK_NOTE_2026,
  KEYS_ATTESTATIONS_2026,
  KEYS_SALARY_CERTIFICATE_2026,
  SALARY_CERTIFICATE_FIELDS_2026,
} from '@taxpresso/rules-ch';
import {
  ABROAD_FIELDS_2026,
  DEBT_CURRENCY_FIELDS_2026,
  KEYS_ABROAD_DOCUMENTS_2026,
} from './abroad-keys.js';
import { BUSINESS_FIELDS_2026, KEYS_BUSINESS_DOCUMENTS_2026 } from './business-keys.js';
import { KEYS_PROPERTY_DOCUMENTS_2026, PROPERTY_FIELDS_2026 } from './property-keys.js';

const GE_GUIDE = 'ge-2025-guide-declaration-pp';
/** Up to CHF 100 million, in centimes. A sanity bound, not a tax constant. */
const MAX = 100_000_000_00;

const money = (
  perPerson: boolean,
  label: KeyDef['label'],
  official: string,
  source: string,
): KeyDef => ({
  type: 'money',
  min: 0,
  max: MAX,
  perPerson,
  multiple: true,
  label,
  official,
  source,
});

export const DOCUMENT_KEYS_2026 = {
  // Salary certificate, federal form 11 (certificat de salaire): packages/rules-ch.
  ...KEYS_SALARY_CERTIFICATE_2026,

  // The attestations every canton asks for: packages/rules-ch (keys/attestations.ts).
  ...KEYS_ATTESTATIONS_2026,

  // The tax office's assessment: bordereaux ICC and IFD and the avis de taxation
  // (ge-2025-guide-declaration-pp p. 53). Household figures, one set per assessment document.
  'assessment.tax': {
    type: 'enum',
    values: ['icc', 'ifd', 'icc_ifd'],
    perPerson: false,
    multiple: true,
    label: {
      en: 'Which tax it is for',
      fr: 'Impôt concerné',
      de: 'Für welche Steuer sie gilt',
      it: 'Quale imposta riguarda',
    },
    official: 'ICC (impôt cantonal et communal), IFD (impôt fédéral direct)',
    source: `${GE_GUIDE} p. 53`,
  },
  'assessment.notification_date': {
    type: 'date',
    perPerson: false,
    multiple: true,
    label: {
      en: 'Date of the assessment',
      fr: 'Date de la taxation',
      de: 'Datum der Veranlagung',
      it: 'Data della tassazione',
    },
    official: 'notification de la décision de taxation',
    source: 'ge-na-law-lpfisc art. 39 al. 1; ch-na-law-lifd art. 132 al. 1 (p. 71)',
  },
  'assessment.taxable_income': money(
    false,
    {
      en: 'Taxable income',
      fr: 'Revenu imposable',
      de: 'Steuerbares Einkommen',
      it: 'Reddito imponibile',
    },
    'Revenu imposable',
    'ch-na-law-lifd art. 131 al. 1 (p. 70)',
  ),
  'assessment.taxable_wealth': money(
    false,
    {
      en: 'Taxable wealth',
      fr: 'Fortune imposable',
      de: 'Steuerbares Vermögen',
      it: 'Sostanza imponibile',
    },
    'Fortune imposable',
    `${GE_GUIDE} p. 52`,
  ),
  'assessment.tax_amount': money(
    false,
    { en: 'Tax amount', fr: 'Montant de l’impôt', de: 'Steuerbetrag', it: 'Importo dell’imposta' },
    'Montant de l’impôt',
    'ch-na-law-lifd art. 131 al. 1 (p. 70)',
  ),
  'assessment.salary_gross': money(
    false,
    {
      en: 'Gross salaries, as assessed',
      fr: 'Salaires bruts retenus',
      de: 'Bruttolöhne, laut Veranlagung',
      it: 'Salari lordi, secondo la tassazione',
    },
    'Salaires bruts',
    `${GE_GUIDE} p. 17`,
  ),
  'assessment.social_contributions': money(
    false,
    {
      en: 'Social insurance contributions, as assessed',
      fr: 'Cotisations AVS/AI retenues',
      de: 'Sozialversicherungsbeiträge, laut Veranlagung',
      it: 'Contributi alle assicurazioni sociali, secondo la tassazione',
    },
    'Cotisations AVS / AI / APG / Chômage',
    `${GE_GUIDE} p. 18`,
  ),
  'assessment.lpp_contributions': money(
    false,
    {
      en: 'Pension fund contributions, as assessed',
      fr: 'Cotisations 2e pilier retenues',
      de: 'Pensionskassenbeiträge, laut Veranlagung',
      it: 'Contributi alla cassa pensione, secondo la tassazione',
    },
    'Cotisations 2e pilier',
    `${GE_GUIDE} p. 18`,
  ),
  'assessment.lpp_buyin': money(
    false,
    {
      en: 'Pension fund buy-ins, as assessed',
      fr: 'Rachats 2e pilier retenus',
      de: 'Einkäufe in die Pensionskasse, laut Veranlagung',
      it: 'Riscatti della cassa pensione, secondo la tassazione',
    },
    'Rachats de la prévoyance professionnelle',
    `${GE_GUIDE} p. 18`,
  ),
  'assessment.pillar3a': money(
    false,
    {
      en: 'Pillar 3a, as assessed',
      fr: '3e pilier A retenu',
      de: 'Säule 3a, laut Veranlagung',
      it: 'Pilastro 3a, secondo la tassazione',
    },
    'Cotisations 3e pilier A',
    `${GE_GUIDE} p. 18`,
  ),
  'assessment.replacement_income': money(
    false,
    {
      en: 'Benefits (unemployment, APG...), as assessed',
      fr: 'Indemnités retenues',
      de: 'Leistungen (Arbeitslosigkeit, EO...), laut Veranlagung',
      it: 'Prestazioni (disoccupazione, IPG...), secondo la tassazione',
    },
    'Perte de salaire, chômage, maladie, accident, militaire',
    `${GE_GUIDE} p. 17`,
  ),
  'assessment.pension': money(
    false,
    {
      en: 'Pensions, as assessed',
      fr: 'Rentes retenues',
      de: 'Renten, laut Veranlagung',
      it: 'Rendite, secondo la tassazione',
    },
    'Rentes',
    `${GE_GUIDE} p. 25`,
  ),
  'assessment.health_premiums': money(
    false,
    {
      en: 'Health insurance premiums, as assessed',
      fr: 'Primes d’assurance-maladie retenues',
      de: 'Krankenkassenprämien, laut Veranlagung',
      it: 'Premi della cassa malati, secondo la tassazione',
    },
    'Primes d’assurance-maladie',
    `${GE_GUIDE} p. 29`,
  ),
  'assessment.medical_costs': money(
    false,
    {
      en: 'Medical costs, as assessed',
      fr: 'Frais médicaux retenus',
      de: 'Krankheitskosten, laut Veranlagung',
      it: 'Spese mediche, secondo la tassazione',
    },
    'Frais médicaux',
    `${GE_GUIDE} p. 14`,
  ),
  'assessment.childcare': money(
    false,
    {
      en: 'Childcare costs, as assessed',
      fr: 'Frais de garde retenus',
      de: 'Kinderbetreuungskosten, laut Veranlagung',
      it: 'Spese per la custodia dei figli, secondo la tassazione',
    },
    'Frais de garde des enfants',
    `${GE_GUIDE} p. 30`,
  ),
  'assessment.donations': money(
    false,
    {
      en: 'Donations, as assessed',
      fr: 'Dons retenus',
      de: 'Spenden, laut Veranlagung',
      it: 'Donazioni, secondo la tassazione',
    },
    'Dons',
    `${GE_GUIDE} p. 15`,
  ),
  'assessment.debt_interest': money(
    false,
    {
      en: 'Private loan interest, as assessed',
      fr: 'Intérêts de dettes privées retenus',
      de: 'Zinsen auf Privatkrediten, laut Veranlagung',
      it: 'Interessi su prestiti privati, secondo la tassazione',
    },
    'Intérêts de dettes privées',
    `${GE_GUIDE} p. 37`,
  ),

  // A lump sum from a pension fund or vested benefits institution (2nd pillar) or from pillar 3a,
  // one per attestation (lpp_capital_attestation, pillar3a_capital_attestation): the institution
  // sends you a copy of what it reports (ch-na-law-lifd art. 129 al. 1 let. b and al. 2, p. 69),
  // declared at 98.12 and taxed apart (ge-2025-guide-declaration-pp p. 13; ../engine/capital.ts).
  'capital.amount': money(
    true,
    {
      en: 'Pension capital paid',
      fr: 'Prestation en capital versée',
      de: 'Ausbezahltes Vorsorgekapital',
      it: 'Capitale di previdenza versato',
    },
    'Prestations en capital du 2e et 3e pilier A',
    `ch-na-law-lifd art. 129 al. 1 let. b and al. 2 (p. 69); ${GE_GUIDE} p. 13`,
  ),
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
    source: 'ch-na-law-lifd art. 38 al. 1bis (p. 32); ge-na-law-lipp art. 45 al. 1',
  },
  // Why it was paid, as the attestation says: the reasons the law allows a lump sum
  // (ch-na-law-opp3 art. 3; ch-na-law-lpp art. 30c). Leaving Switzerland is taxed at source
  // (ge-2026-source-directives p. 39) and another reason may go elsewhere (98.75): not computed.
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

  // Bank statements, tax statements, crypto and life insurance: ./document-keys-wealth.ts.
  ...DOCUMENT_KEYS_WEALTH_2026,

  // A short note from the user that settles a "Check this" item (SPEC.md section 5.8): rules-ch.
  ...KEY_CHECK_NOTE_2026,

  // Self-employment: the business's accounts and the AVS statements (./business-keys.ts).
  ...KEYS_BUSINESS_DOCUMENTS_2026,

  // A property abroad: the country's tax notice, the deed, the management account, and a loan
  // statement in another currency (./abroad-keys.ts).
  ...KEYS_ABROAD_DOCUMENTS_2026,

  // A property in Geneva: the AFC's letter or avis de taxation immobilier, the management account of
  // a property let, the upkeep invoices and the PPE charges statement (./property-keys.ts).
  ...KEYS_PROPERTY_DOCUMENTS_2026,
} as const satisfies KeyRegistry;

export type DocumentKey2026 = keyof typeof DOCUMENT_KEYS_2026;

/**
 * Which values each kind of document can give (the schema Claude reads against, SPEC.md 5.3).
 * Kinds not listed give no values yet: their details (whose, which year, period, issuer) still count.
 */
export const DOCUMENT_FIELDS_2026: Partial<Record<DocumentKind, readonly DocumentKey2026[]>> = {
  salary_certificate: SALARY_CERTIFICATE_FIELDS_2026,
  ...ATTESTATION_FIELDS_2026,
  tax_assessment: [
    'assessment.tax',
    'assessment.notification_date',
    'assessment.taxable_income',
    'assessment.taxable_wealth',
    'assessment.tax_amount',
    'assessment.salary_gross',
    'assessment.social_contributions',
    'assessment.lpp_contributions',
    'assessment.lpp_buyin',
    'assessment.pillar3a',
    'assessment.replacement_income',
    'assessment.pension',
    'assessment.health_premiums',
    'assessment.medical_costs',
    'assessment.childcare',
    'assessment.donations',
    'assessment.debt_interest',
  ],
  ...DOCUMENT_FIELDS_WEALTH_2026,
  lpp_capital_attestation: ['capital.amount', 'capital.date', 'capital.reason'],
  pillar3a_capital_attestation: ['capital.amount', 'capital.date', 'capital.reason'],
  ...BUSINESS_FIELDS_2026,
  ...ABROAD_FIELDS_2026,
  // A loan statement: in francs, or in the loan's own currency (a mortgage abroad).
  debt_interest: [...ATTESTATION_FIELDS_2026.debt_interest, ...DEBT_CURRENCY_FIELDS_2026],
  ...PROPERTY_FIELDS_2026,
  // The mortgage on a property in Geneva: the lender's statement, like any loan statement in
  // francs, on E1 55.20 (intérêts et dettes hypothécaires).
  mortgage_statement: ATTESTATION_FIELDS_2026.debt_interest,
};

/** The keys a document of this kind can give, or none. */
export function documentFields(kind: DocumentKind | undefined): readonly DocumentKey2026[] {
  return (kind && DOCUMENT_FIELDS_2026[kind]) || [];
}

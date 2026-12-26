// Values read from the attestations every canton asks for (SPEC.md section 5.5): pillar 3a, pension
// fund buy-ins, health insurance, medical costs, childcare, donations, loans, benefits and pensions.
// They repeat, one value per document: the instance is the document id. The same documents in every
// canton; the terms and sources below are those of the first canton, Geneva
// (ge-2025-guide-declaration-pp), and of the salary certificate guide (std-lohnausweis-wegleitung-
// 2026-fr). A canton gives its own official term where its form names it differently.
import type { DocumentKind, KeyDef, KeyRegistry } from '@taxpresso/ledger';

const WAGE_GUIDE = 'std-lohnausweis-wegleitung-2026-fr';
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

export const KEYS_ATTESTATIONS_2026 = {
  'pillar3a.paid': money(
    true,
    {
      en: 'Paid into pillar 3a',
      fr: 'Versé au 3e pilier A',
      de: 'In die Säule 3a einbezahlt',
      it: 'Versato nel pilastro 3a',
    },
    'Cotisations 3e pilier A',
    `${GE_GUIDE} p. 18`,
  ),
  'lpp.buyin': money(
    true,
    {
      en: 'Pension fund buy-in (2nd pillar)',
      fr: 'Rachat de prévoyance professionnelle',
      de: 'Einkauf in die Pensionskasse (2. Säule)',
      it: 'Riscatto della cassa pensione (2° pilastro)',
    },
    'Rachats de la prévoyance professionnelle',
    `${GE_GUIDE} p. 18`,
  ),
  'health.premiums': money(
    false,
    {
      en: 'Health insurance premiums paid',
      fr: 'Primes d’assurance-maladie payées',
      de: 'Bezahlte Krankenkassenprämien',
      it: 'Premi della cassa malati pagati',
    },
    'Primes d’assurance-maladie',
    `${GE_GUIDE} p. 29`,
  ),
  'health.subsidy': money(
    false,
    {
      en: 'Health insurance subsidy received',
      fr: 'Subside d’assurance-maladie reçu',
      de: 'Erhaltene Prämienverbilligung',
      it: 'Riduzione dei premi ricevuta',
    },
    'Subsides de l’assurance-maladie',
    `${GE_GUIDE} p. 27`,
  ),
  'medical.costs': money(
    false,
    {
      en: 'Medical costs you paid',
      fr: 'Frais médicaux payés',
      de: 'Selbst bezahlte Krankheitskosten',
      it: 'Spese mediche a tuo carico',
    },
    'Frais médicaux',
    `${GE_GUIDE} p. 14`,
  ),
  'childcare.costs': money(
    false,
    {
      en: 'Childcare costs paid',
      fr: 'Frais de garde payés',
      de: 'Bezahlte Kinderbetreuungskosten',
      it: 'Spese per la custodia dei figli pagate',
    },
    'Frais de garde des enfants',
    `${GE_GUIDE} p. 30`,
  ),
  'donation.amount': money(
    false,
    { en: 'Donation', fr: 'Don', de: 'Spende', it: 'Donazione' },
    'Dons',
    `${GE_GUIDE} p. 15`,
  ),
  'debt.interest': money(
    false,
    {
      en: 'Interest paid on a private loan',
      fr: 'Intérêts payés sur un emprunt privé',
      de: 'Zinsen auf einem Privatkredit',
      it: 'Interessi pagati su un prestito privato',
    },
    'Intérêts de dettes privées',
    `${GE_GUIDE} p. 37`,
  ),
  'debt.balance': money(
    false,
    {
      en: 'Debt on 31 December',
      fr: 'Dette au 31 décembre',
      de: 'Schuld am 31. Dezember',
      it: 'Debito al 31 dicembre',
    },
    'Dettes chirographaires et hypothécaires',
    `${GE_GUIDE} p. 37`,
  ),
  'replacement.amount': money(
    true,
    {
      en: 'Benefits received (unemployment, APG, sickness, accident)',
      fr: 'Indemnités reçues (chômage, APG, maladie, accident)',
      de: 'Erhaltene Taggelder (Arbeitslosigkeit, EO, Krankheit, Unfall)',
      it: 'Indennità ricevute (disoccupazione, IPG, malattia, infortunio)',
    },
    'Perte de salaire, chômage, maladie, accident, militaire',
    `${GE_GUIDE} p. 17`,
  ),
  'replacement.type': {
    type: 'enum',
    values: [
      'unemployment',
      'apg_service',
      'maternity_paternity',
      'sickness_accident',
      'disability',
      'other',
    ],
    perPerson: true,
    multiple: true,
    label: {
      en: 'Kind of benefit',
      fr: 'Type d’indemnité',
      de: 'Art der Leistung',
      it: 'Tipo di prestazione',
    },
    official: 'Perte de salaire, chômage, maladie, accident, militaire',
    source: `${GE_GUIDE} p. 17`,
  },
  'replacement.paid_to_employer': {
    type: 'boolean',
    perPerson: true,
    multiple: true,
    label: {
      en: 'Paid to your employer, who passed it on with your salary',
      fr: 'Versé à votre employeur, qui l’a payé avec le salaire',
      de: 'An deinen Arbeitgeber bezahlt, der sie mit dem Lohn weitergab',
      it: 'Versate al datore di lavoro, che le ha girate con il salario',
    },
    official: 'indemnités versées par l’employeur',
    source: `${WAGE_GUIDE} p. 13 (Cm 34, 35)`,
  },
  // Benefits paid by the insurance fund itself are taxed at source by the fund, which states the tax
  // it withheld (ch-na-law-lifd p. 50, art. 88 al. 1 let. b; ge-2026-source-directives p. 28 and
  // p. 50, ch. 5.2.2.5 and 8.1.3.4).
  'replacement.source_tax': money(
    true,
    {
      en: 'Tax withheld at source from the benefits',
      fr: 'Impôt retenu à la source sur les indemnités',
      de: 'Auf den Leistungen abgezogene Quellensteuer',
      it: 'Imposta alla fonte trattenuta sulle prestazioni',
    },
    'Impôt à la source retenu',
    'ch-na-law-lifd p. 50 (art. 88 al. 1 let. b)',
  ),
  'pension.amount': money(
    true,
    { en: 'Pension received', fr: 'Rente reçue', de: 'Erhaltene Rente', it: 'Rendita ricevuta' },
    'Rentes',
    `${GE_GUIDE} p. 25`,
  ),
  'pension.type': {
    type: 'enum',
    values: ['avs_ai', 'occupational', 'other'],
    perPerson: true,
    multiple: true,
    label: {
      en: 'Kind of pension',
      fr: 'Type de rente',
      de: 'Art der Rente',
      it: 'Tipo di rendita',
    },
    official: 'Rentes AVS / AI, rentes de la prévoyance professionnelle, autres rentes',
    source: `${GE_GUIDE} p. 25 and 26`,
  },
} as const satisfies KeyRegistry;

export const KEY_CHECK_NOTE_2026 = {
  // A short note from the user that settles a "Check this" item (SPEC.md section 5.8).
  // The instance is the check id.
  'check.note': {
    type: 'string',
    perPerson: false,
    multiple: true,
    label: {
      en: 'Your note on something to check',
      fr: 'Votre remarque sur un point à vérifier',
      de: 'Deine Notiz zu einem Prüfpunkt',
      it: 'La tua nota su un punto da verificare',
    },
  },
} as const satisfies KeyRegistry;

export type AttestationKey = keyof typeof KEYS_ATTESTATIONS_2026;

/**
 * Which values each kind of attestation gives (the schema Claude reads against, SPEC.md 5.3), in
 * every canton.
 */
export const ATTESTATION_FIELDS_2026 = {
  pillar3a_attestation: ['pillar3a.paid'],
  lpp_buyin: ['lpp.buyin'],
  health_premiums: ['health.premiums', 'health.subsidy'],
  medical_invoice: ['medical.costs'],
  childcare_invoice: ['childcare.costs'],
  donation_receipt: ['donation.amount'],
  debt_interest: ['debt.interest', 'debt.balance'],
  replacement_income_certificate: [
    'replacement.amount',
    'replacement.type',
    'replacement.paid_to_employer',
    'replacement.source_tax',
  ],
  pension_certificate: ['pension.amount', 'pension.type'],
} as const satisfies Partial<Record<DocumentKind, readonly AttestationKey[]>>;

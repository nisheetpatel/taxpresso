// Keys for self-employment in every canton but Geneva (which has its own, with its annexe B's
// rubrics: packages/rules-ge, 2026/business-keys.ts): the answers (the profile), the values read
// from the business's accounts and from the statements of the AVS compensation fund (one per
// document: the instance is the document id), and the user's own rough profit until those are in.
// The names are Geneva's where they mean the same thing, so a ledger reads alike in every canton;
// each canton gives its form's terms (`businessKeys`).
//
// The accounts are given without the owner's own AVS/AI/APG contributions, which come from the
// fund's statements: each canton puts them where its return wants them (../business/in-canton.ts).
import type { DocumentKind, KeyDef, KeyRegistry } from '@taxpresso/ledger';

const LAW = 'ch-na-law-lifd';
const RECORDS = 'ch-2026-form-selbstaendige-vereinfacht-15a';
/** Up to CHF 100 million, in centimes. A sanity bound, not a tax constant. */
const MAX = 100_000_000_00;

const money = (label: KeyDef['label'], source: string, perDocument: boolean): KeyDef => ({
  type: 'money',
  min: 0,
  max: MAX,
  perPerson: true,
  ...(perDocument ? { multiple: true } : {}),
  label,
  source,
});

/** What the questions ask about the business (data/ch/2026/self-employment.yaml, business_form...). */
export const KEYS_BUSINESS_2026 = {
  'profile.business_form': {
    type: 'enum',
    values: ['sole_proprietor', 'partnership'],
    perPerson: true,
    label: {
      en: 'How the business is organised',
      fr: 'Nature juridique de l’activité',
      de: 'Rechtsform des Geschäfts',
      it: 'Forma giuridica dell’attività',
    },
    source: `${LAW} art. 18 (p. 11)`,
  },
  'profile.business_year': {
    type: 'enum',
    values: ['calendar', 'other_closing', 'started', 'no_closing', 'two_closings', 'stopped'],
    perPerson: true,
    label: {
      en: 'The business year',
      fr: 'L’exercice comptable',
      de: 'Geschäftsjahr',
      it: 'Esercizio commerciale',
    },
    source: `${LAW} art. 41 (p. 33)`,
  },
  'profile.business_place': {
    type: 'enum',
    values: ['home_commune', 'other_commune', 'outside_canton'],
    perPerson: true,
    label: {
      en: 'Where the business is',
      fr: 'Lieu de l’activité',
      de: 'Wo das Geschäft ist',
      it: 'Dove si trova l’attività',
    },
    source: `${LAW} art. 18 (p. 11)`,
  },
  'profile.business_special': {
    type: 'enum_list',
    values: [
      'real_estate',
      'vat',
      'transfer',
      'reserves',
      'method_change',
      'own_pension',
      'spouse_works',
      'private_costs',
      'avs_provision',
      'participations',
      'farm',
      'several',
    ],
    perPerson: true,
    label: {
      en: 'Special situations of the business',
      fr: 'Situations particulières de l’activité',
      de: 'Besondere Situationen des Geschäfts',
      it: 'Situazioni particolari dell’attività',
    },
    source: `${LAW} art. 18 to 19 and 27 to 30 (p. 11 to 13 and 21 to 23)`,
  },
  'profile.business_losses': {
    type: 'boolean',
    perPerson: true,
    label: {
      en: 'Business losses of earlier years not deducted yet',
      fr: 'Pertes commerciales d’années précédentes pas encore déduites',
      de: 'Noch nicht abgezogene Geschäftsverluste früherer Jahre',
      it: 'Perdite commerciali di anni precedenti non ancora dedotte',
    },
    source: `${LAW} art. 31 al. 1 (p. 23)`,
  },
  // The losses themselves, as the last assessment shows them, for each tax.
  'business.losses_icc': money(
    {
      en: 'Losses not deducted yet, cantonal tax',
      fr: 'Pertes pas encore déduites, impôt cantonal',
      de: 'Noch nicht abgezogene Verluste, Kantonssteuer',
      it: 'Perdite non ancora dedotte, imposta cantonale',
    },
    `${LAW} art. 31 al. 1 (p. 23)`,
    false,
  ),
  'business.losses_ifd': money(
    {
      en: 'Losses not deducted yet, federal tax',
      fr: 'Pertes pas encore déduites, impôt fédéral',
      de: 'Noch nicht abgezogene Verluste, Bundessteuer',
      it: 'Perdite non ancora dedotte, imposta federale',
    },
    `${LAW} art. 31 al. 1 (p. 23)`,
    false,
  ),
  // Until the accounts are in: what the user says, in francs, flagged as an estimate (SPEC.md
  // sections 8 and 9). Never filed.
  'plan.business_profit': money(
    {
      en: 'Expected profit of your business this year, after your own AVS contributions',
      fr: 'Bénéfice attendu de votre activité cette année, après vos propres cotisations AVS',
      de: 'Erwarteter Gewinn deines Geschäfts dieses Jahr, nach deinen eigenen AHV-Beiträgen',
      it: 'Utile previsto della tua attività quest’anno, dopo i tuoi contributi AVS',
    },
    `${LAW} art. 18 (p. 11); ch-na-law-opp3 art. 7 al. 1 let. b (p. 6)`,
    false,
  ),
  'business.name': {
    type: 'string',
    perPerson: true,
    multiple: true,
    label: {
      en: 'Name of the business',
      fr: 'Nom ou raison sociale',
      de: 'Name des Geschäfts',
      it: 'Nome dell’attività',
    },
    source: `${RECORDS} p. 1`,
  },
  'business.period_from': {
    type: 'date',
    perPerson: true,
    multiple: true,
    label: {
      en: 'Business year from',
      fr: 'Exercice comptable du',
      de: 'Geschäftsjahr von',
      it: 'Esercizio dal',
    },
    source: `${LAW} art. 41 al. 2 (p. 33)`,
  },
  'business.period_to': {
    type: 'date',
    perPerson: true,
    multiple: true,
    label: {
      en: 'Business year to',
      fr: 'Exercice comptable au',
      de: 'Geschäftsjahr bis',
      it: 'Esercizio al',
    },
    source: `${LAW} art. 41 al. 2 (p. 33)`,
  },
  'business.turnover': money(
    {
      en: 'Turnover: fees, sales',
      fr: 'Chiffre d’affaires : honoraires, ventes',
      de: 'Umsatz: Honorare, Verkäufe',
      it: 'Cifra d’affari: onorari, vendite',
    },
    `${LAW} art. 18 al. 1 (p. 11)`,
    true,
  ),
  'business.benefits': money(
    {
      en: 'Benefits received for lost earnings, booked in the accounts',
      fr: 'Indemnités pour perte de gain reçues, comptabilisées dans les comptes',
      de: 'Erhaltene Leistungen für Erwerbsausfall, in der Buchhaltung verbucht',
      it: 'Indennità ricevute per perdita di guadagno, contabilizzate nei conti',
    },
    `${LAW} art. 18 al. 1 (p. 11)`,
    true,
  ),
  'business.financial_income': money(
    {
      en: 'Financial income of the business',
      fr: 'Produits financiers de l’activité',
      de: 'Finanzertrag des Geschäfts',
      it: 'Proventi finanziari dell’attività',
    },
    `${LAW} art. 18 (p. 11)`,
    true,
  ),
  'business.other_income': money(
    {
      en: 'Other income of the business',
      fr: 'Autres produits de l’activité',
      de: 'Übriger Ertrag des Geschäfts',
      it: 'Altri proventi dell’attività',
    },
    `${LAW} art. 18 (p. 11)`,
    true,
  ),
  'business.costs_goods': money(
    {
      en: 'Materials, goods and services bought',
      fr: 'Charges de matières, marchandises et services',
      de: 'Eingekauftes Material, Waren und Dienstleistungen',
      it: 'Materiale, merci e servizi acquistati',
    },
    `${LAW} art. 27 (p. 21)`,
    true,
  ),
  'business.costs_staff': money(
    {
      en: 'Staff costs (without your own pay and your own AVS contributions)',
      fr: 'Charges du personnel (sans votre propre salaire ni vos propres cotisations AVS)',
      de: 'Personalaufwand (ohne deinen eigenen Lohn und deine eigenen AHV-Beiträge)',
      it: 'Spese per il personale (senza il tuo compenso né i tuoi contributi AVS)',
    },
    `${LAW} art. 27 (p. 21)`,
    true,
  ),
  'business.depreciation': money(
    { en: 'Depreciation', fr: 'Amortissements', de: 'Abschreibungen', it: 'Ammortamenti' },
    `${LAW} art. 28 (p. 22)`,
    true,
  ),
  'business.provisions': money(
    { en: 'Provisions', fr: 'Provisions', de: 'Rückstellungen', it: 'Accantonamenti' },
    `${LAW} art. 29 (p. 23)`,
    true,
  ),
  'business.interest': money(
    {
      en: 'Interest on business debts (not on your own capital)',
      fr: 'Intérêts de dettes commerciales (pas sur votre propre capital)',
      de: 'Zinsen auf Geschäftsschulden (nicht auf deinem Eigenkapital)',
      it: 'Interessi sui debiti dell’attività (non sul tuo capitale proprio)',
    },
    `${LAW} art. 27 al. 2 let. d (p. 21)`,
    true,
  ),
  'business.costs_other': money(
    {
      en: 'Overheads and other operating costs (without your own AVS contributions)',
      fr: 'Frais généraux et autres charges (sans vos propres cotisations AVS)',
      de: 'Gemeinkosten und übriger Betriebsaufwand (ohne deine eigenen AHV-Beiträge)',
      it: 'Spese generali e altri costi d’esercizio (senza i tuoi contributi AVS)',
    },
    `${LAW} art. 27 (p. 21)`,
    true,
  ),
  'business.current_assets': money(
    {
      en: 'Current assets on the closing date',
      fr: 'Actifs circulants à la clôture',
      de: 'Umlaufvermögen am Abschlusstag',
      it: 'Attivo circolante alla data di chiusura',
    },
    `${RECORDS} p. 1`,
    true,
  ),
  'business.fixed_assets': money(
    {
      en: 'Fixed assets on the closing date',
      fr: 'Actifs immobilisés à la clôture',
      de: 'Anlagevermögen am Abschlusstag',
      it: 'Attivo fisso alla data di chiusura',
    },
    `${RECORDS} p. 1`,
    true,
  ),
  'business.liabilities': money(
    {
      en: 'Business debts and provisions on the closing date',
      fr: 'Dettes commerciales et provisions à la clôture',
      de: 'Geschäftsschulden und Rückstellungen am Abschlusstag',
      it: 'Debiti dell’attività e accantonamenti alla data di chiusura',
    },
    `${RECORDS} p. 1`,
    true,
  ),
  'avs.contributions_year': money(
    {
      en: 'Your own AVS/AI/APG contributions for the business year',
      fr: 'Vos propres cotisations AVS/AI/APG pour l’exercice',
      de: 'Deine eigenen AHV/IV/EO-Beiträge für das Geschäftsjahr',
      it: 'I tuoi contributi AVS/AI/IPG per l’esercizio',
    },
    `${LAW} art. 33 al. 1 let. d and f (p. 25)`,
    true,
  ),
  'avs.contributions_earlier': money(
    {
      en: 'Further AVS/AI/APG contributions paid after final decisions for earlier years',
      fr: 'Cotisations AVS/AI/APG complémentaires payées selon les décisions définitives d’années antérieures',
      de: 'Weitere AHV/IV/EO-Beiträge nach definitiven Verfügungen für frühere Jahre',
      it: 'Altri contributi AVS/AI/IPG pagati dopo decisioni definitive per anni precedenti',
    },
    `${LAW} art. 33 al. 1 let. d and f (p. 25)`,
    true,
  ),
  'avs.family_allowances': money(
    {
      en: 'Family allowances the fund paid you directly for the year',
      fr: 'Allocations familiales versées directement par la caisse pour l’année',
      de: 'Familienzulagen, die dir die Kasse für das Jahr direkt ausbezahlt hat',
      it: 'Assegni familiari versati direttamente dalla cassa per l’anno',
    },
    `${LAW} art. 16 al. 1 (p. 9)`,
    true,
  ),
} as const satisfies KeyRegistry;

export type BusinessKey = keyof typeof KEYS_BUSINESS_2026;

/**
 * Which values each kind of document gives: the accounts (balance sheet and profit and loss
 * account) or the simple records of a business without them, and the statements of the AVS
 * compensation fund.
 */
export const BUSINESS_DOCUMENT_FIELDS_2026 = {
  business_accounts: [
    'business.name',
    'business.period_from',
    'business.period_to',
    'business.turnover',
    'business.benefits',
    'business.financial_income',
    'business.other_income',
    'business.costs_goods',
    'business.costs_staff',
    'business.depreciation',
    'business.provisions',
    'business.interest',
    'business.costs_other',
    'business.current_assets',
    'business.fixed_assets',
    'business.liabilities',
  ],
  avs_contributions: [
    'avs.contributions_year',
    'avs.contributions_earlier',
    'avs.family_allowances',
  ],
} as const satisfies Partial<Record<DocumentKind, readonly BusinessKey[]>>;

/** A canton's own terms for the keys: the official word of its form or guide, with its page. */
export type BusinessTerms = Partial<
  Record<BusinessKey, readonly [official: string, source: string]>
>;

/** The keys of a business for a canton, with its form's terms. */
export function businessKeys(terms: BusinessTerms): KeyRegistry {
  return Object.fromEntries(
    Object.entries(KEYS_BUSINESS_2026).map(([k, def]) => {
      const term = terms[k as BusinessKey];
      return [k, term ? { ...def, official: term[0], source: term[1] } : def];
    }),
  );
}

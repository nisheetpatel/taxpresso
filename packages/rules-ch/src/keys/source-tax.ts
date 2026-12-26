// Ledger keys of tax at source in the cantons other than Geneva (./../source-tax/law.ts), spread
// into each canton's keys. Geneva has its own (packages/rules-ge, 2026/keys.ts) under the same
// names, with its own terms and its tables' codes. Asked by data/ch/2026/source-tax.yaml, and on the
// card of the ordinary assessment.
import type { KeyRegistry } from '@taxpresso/ledger';
import { FEDERAL_SOURCE_TAX, SOURCE_TAX_CODES } from '../source-tax/law.js';

const F = FEDERAL_SOURCE_TAX;

export const KEYS_SOURCE_TAX_2026 = {
  // Already assessed ordinarily after tax at source in an earlier year: a fact, which holds every
  // year while taxed at source.
  'profile.tou': {
    type: 'enum',
    values: ['already', 'no'],
    perPerson: true,
    label: {
      en: 'Already assessed ordinarily after tax at source',
      fr: 'Déjà taxé de façon ordinaire après l’impôt à la source',
      de: 'Bereits nachträglich ordentlich veranlagt',
      it: 'Già tassato in via ordinaria dopo l’imposta alla fonte',
    },
    official: 'nachträgliche ordentliche Veranlagung (NOV), taxation ordinaire ultérieure (TOU)',
    source: F.previousTou,
  },
  // A single parent taxed at source who lives with the children's other parent: the tariff depends
  // on which of the two earns more (./../source-tax/tariff.ts).
  'profile.lives_with_other_parent': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Lives with the children’s other parent, unmarried',
      fr: 'Vit en couple avec l’autre parent des enfants, sans être marié(e)',
      de: 'Lebt unverheiratet mit dem anderen Elternteil der Kinder zusammen',
      it: 'Vive con l’altro genitore dei figli, senza matrimonio',
    },
    source: 'ch-na-is-circulaire-45 p. 16 (ch. 4.3)',
  },
  'profile.parent_earns_more': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Earns more than the children’s other parent (gross)',
      fr: 'Gagne plus que l’autre parent des enfants (brut)',
      de: 'Verdient mehr als der andere Elternteil der Kinder (brutto)',
      it: 'Guadagna più dell’altro genitore dei figli (lordo)',
    },
    source: 'ch-na-is-circulaire-45 p. 16 (ch. 4.3)',
  },
  'plan.source_tax_withheld': {
    type: 'money',
    min: 0,
    max: 10_000_000_00,
    perPerson: true,
    label: {
      en: 'Tax withheld at source for the year',
      fr: 'Impôt retenu à la source pour l’année',
      de: 'Quellensteuer des Jahres',
      it: 'Imposta alla fonte trattenuta nell’anno',
    },
    official: 'Quellensteuerabzug, retenue de l’impôt à la source (salary certificate box 12)',
  },
  'plan.source_tax_tariff': {
    type: 'enum',
    values: [...SOURCE_TAX_CODES],
    perPerson: true,
    label: {
      en: 'Source-tax tariff on the payslip',
      fr: 'Barème de l’impôt à la source',
      de: 'Quellensteuertarif auf der Lohnabrechnung',
      it: 'Tariffa dell’imposta alla fonte sulla busta paga',
    },
    source: 'ch-na-ordonnance-impot-source p. 1 (art. 1 al. 1)',
  },
  'plan.tou_other_income': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Other income not taxed at source, over the limit',
      fr: 'Autres revenus non imposés à la source, au-dessus de la limite',
      de: 'Anderes, nicht an der Quelle besteuertes Einkommen über der Grenze',
      it: 'Altri redditi non tassati alla fonte, oltre il limite',
    },
    source: F.compulsoryCases,
  },
  'plan.tou_taxable_wealth': {
    type: 'boolean',
    perPerson: false,
    label: {
      en: 'Taxable wealth on 31 December, over the limit',
      fr: 'Fortune imposable au 31 décembre, au-dessus de la limite',
      de: 'Steuerbares Vermögen am 31. Dezember über der Grenze',
      it: 'Sostanza imponibile al 31 dicembre, oltre il limite',
    },
    source: F.compulsoryCases,
  },
} as const satisfies KeyRegistry;

// A made-up canton's law, to test the shared logic with every kind of limit. Not a real canton's.
import { FEDERAL_GROSS_LIMIT, FEDERAL_SOURCE_TAX, type SourceTaxLaw } from '../../src/index.js';

const text = (en: string) => ({ en, fr: en, de: en, it: en });

export const madeUpLaw = (over: Partial<SourceTaxLaw> = {}): SourceTaxLaw => ({
  canton: 'ZH',
  taxYear: 2026,
  model: { value: 'month', source: 'made-up p. 1' },
  tariffFile: 'made-up',
  church: {
    kind: 'answer',
    key: 'zh.church',
    payers: ['reformed', 'catholic'],
    couple: 'own',
    source: 'made-up p. 2',
  },
  names: {
    tax: 'Quellensteuer',
    assessment: 'nachträgliche ordentliche Veranlagung',
    short: 'NOV',
  },
  gross: FEDERAL_GROSS_LIMIT,
  otherIncome: { kind: 'at_least', centimes: 300_000, source: 'made-up p. 3' },
  wealth: {
    kind: 'at_least',
    centimes: 8_000_000,
    coupleCentimes: 16_000_000,
    source: 'made-up p. 3',
  },
  request: {
    how: text('Ask online.'),
    url: 'https://www.zh.ch/',
    label: text('The page'),
    source: 'made-up p. 4',
  },
  compulsory: { how: text('Tell the tax office.'), source: 'made-up p. 4' },
  notes: [],
  facts: { ...FEDERAL_SOURCE_TAX },
  ...over,
});

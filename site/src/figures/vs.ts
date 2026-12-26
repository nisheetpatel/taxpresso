// Valais's figures for its reference page, read from packages/rules-vs (see ./shared.ts). Terms as the
// package prints them (rules-vs rubrics.ts, from the Valais return). Prepared for 2026 only: the
// table has no column for the year before. The canton has no multiplier: it indexes its own scale.

import { AMOUNTS_2026 as A } from '../../../packages/rules-vs/src/2026/amounts.ts';
import { COMMUNES_2026 } from '../../../packages/rules-vs/src/2026/communes.ts';
import type { VsCommune } from '../../../packages/rules-vs/src/communes.ts';
import {
  type CantonFigures,
  chf,
  communeTable,
  debtInterest,
  deduction,
  family,
  limit,
  meals,
  medical,
  one,
  pct,
  percent,
  pillar3a,
  shareMinMax,
  TAX_YEAR,
} from './shared.ts';

const { child, donationsMaxBp } = A;

export const figures: CantonFigures = {
  code: 'VS',
  lang: 'fr',
  how: 'indexed',
  term: 'coefficient communal',
  base: 'barème communal',
  tax: 'impôts cantonal et communal',
  canton: null,
  wide: [],
  communes: communeTable<VsCommune>({
    lang: 'fr',
    years: [{ year: TAX_YEAR, table: COMMUNES_2026 }],
    key: (c) => String(c.bfs),
    name: (c) => c.name,
    columns: [
      {
        label: { term: 'coefficient communal' },
        year: TAX_YEAR,
        cell: (c) => [percent(c.coefficient)],
      },
      { label: { term: 'indexation' }, year: TAX_YEAR, cell: (c) => [percent(c.index)] },
      {
        label: { church: 'catholicOfCommuneTax' },
        year: TAX_YEAR,
        cell: (c) => (c.catholic === undefined ? [] : [pct(c.catholic)]),
      },
    ],
  }),
  deductions: [
    deduction('professional', 'Autres dépenses professionnelles', [
      shareMinMax(A.professionalFlat),
    ]),
    deduction('meals', 'Repas pris hors du domicile', [meals(A.meals)]),
    deduction('pillar3a', 'Prévoyance individuelle liée (pilier 3a)', [pillar3a(A.pillar3a)]),
    deduction(
      'insurance',
      'Primes d’assurance vie, maladie et accidents ; intérêts de capitaux d’épargne',
      [family(A.insurance)],
    ),
    deduction('debtInterest', 'Intérêts passifs privés', [debtInterest(A.debtInterestExtra)]),
    deduction('childcare', 'Frais de garde des enfants par des tiers', [
      one('perChildMax', A.childcare),
    ]),
    deduction('training', 'Frais de formation et de perfectionnement', [
      one('perPersonMax', A.training),
    ]),
    deduction('twoEarner', 'Sur l’un des revenus du travail des conjoints', [
      one('twoEarnerMax', A.twoEarner),
    ]),
    deduction('party', 'Dons en faveur d’un parti politique', [one('atMost', A.party)]),
    deduction('donations', 'Prestations bénévoles versées à des personnes morales', [
      limit('donationsShare', { share: pct(donationsMaxBp.value) }, donationsMaxBp.source),
    ]),
    deduction('medical', 'Frais de maladie et de guérison', [medical(A.medicalThresholdBp)]),
    deduction('child', 'Enfants à charge', [
      limit(
        'childAges',
        {
          small: chf(child.value.under6),
          young: chf(child.value.from6),
          older: chf(child.value.from16),
          extra: chf(child.value.fromThird),
        },
        child.source,
      ),
    ]),
    deduction('childTaxReduction', null, [one('taxReduction', A.childRebate, 'amount')]),
  ],
};

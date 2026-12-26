// Neuchâtel's figures for its reference page, read from packages/rules-ne (see ./shared.ts). Terms
// as the package prints them (rules-ne rubrics.ts, from the pages of the Neuchâtel return). Its
// communes are prepared for 2026 only: the table has no column for the year before. No church
// column: the churches' contribution is voluntary (docs/sources/ne/NOTES.md).

import { AMOUNTS_2026 as A } from '../../../packages/rules-ne/src/2026/amounts.ts';
import { COMMUNES_2026 } from '../../../packages/rules-ne/src/2026/communes.ts';
import { COEFFICIENT_2026 } from '../../../packages/rules-ne/src/2026/tariffs.ts';
import type { NeCommune } from '../../../packages/rules-ne/src/communes.ts';
import {
  type CantonFigures,
  cantonRate,
  chf,
  communeTable,
  debtInterest,
  deduction,
  donations,
  family,
  limit,
  meals,
  medical,
  one,
  pct,
  pillar3a,
  PREVIOUS_YEAR,
  TAX_YEAR,
} from './shared.ts';

const { professionalFlat, insurance, twoEarner, children, childRebate } = A;

export const figures: CantonFigures = {
  code: 'NE',
  lang: 'fr',
  how: 'percent',
  term: 'coefficient communal',
  base: 'impôt de base',
  tax: 'impôts cantonal et communal',
  canton: {
    term: 'coefficient cantonal',
    // The decree of 2025 is for 2025 and 2026 and the library files it under 2025: the page links
    // the law it amends, as in force in 2026, and the canton's own table instead.
    rates: [cantonRate(TAX_YEAR, COEFFICIENT_2026, pct)].map((r) => ({
      ...r,
      sources: r.sources.filter((c) => c.taxYear !== PREVIOUS_YEAR),
    })),
  },
  wide: [],
  communes: communeTable<NeCommune>({
    lang: 'fr',
    years: [{ year: TAX_YEAR, table: COMMUNES_2026 }],
    key: (c) => String(c.bfs),
    name: (c) => c.name,
    columns: [
      { label: { term: 'coefficient communal' }, year: TAX_YEAR, cell: (c) => [pct(c.rate)] },
    ],
  }),
  deductions: [
    deduction('professional', 'Autres frais professionnels', [
      limit(
        'shareLowSalary',
        {
          rate: pct(professionalFlat.value.rateBp),
          min: chf(professionalFlat.value.min),
          max: chf(professionalFlat.value.max),
          lowRate: pct(professionalFlat.value.lowRateBp),
          low: chf(professionalFlat.value.lowSalary),
        },
        professionalFlat.source,
      ),
    ]),
    deduction('meals', 'Repas pris hors du domicile', [meals(A.meals)]),
    deduction('pillar3a', 'Prévoyance individuelle liée (pilier 3a)', [pillar3a(A.pillar3a)]),
    deduction(
      'insurance',
      'Primes d’assurances-vie, maladie, accident et intérêts des capitaux d’épargne',
      [
        family({
          value: {
            married: insurance.value.married,
            other: insurance.value.other,
            perChild: insurance.value.perPerson,
          },
          source: insurance.source,
        }),
        limit(
          'noPension',
          { married: chf(insurance.value.marriedNone), other: chf(insurance.value.otherNone) },
          insurance.source,
        ),
      ],
    ),
    deduction('debtInterest', 'Intérêts passifs', [debtInterest(A.debtInterestExtra)]),
    deduction('childcare', 'Frais de garde', [one('perChildMax', A.childcare)]),
    deduction('training', 'Frais de formation et de perfectionnement', [one('atMost', A.training)]),
    deduction('twoEarner', 'Déduction sur l’un des revenus du travail des conjoints', [
      limit(
        'twoEarnerShareMax',
        { share: pct(twoEarner.value.rateBp), max: chf(twoEarner.value.max) },
        twoEarner.source,
      ),
    ]),
    deduction('party', 'Versements aux partis politiques', [one('atMost', A.party)]),
    deduction('donations', 'Versements bénévoles, dons', [donations(A.donations)]),
    deduction('medical', 'Frais médicaux', [medical(A.medicalThresholdBp)]),
    deduction('child', 'Déduction pour enfants à charge', [
      limit(
        'childBands',
        {
          small: chf(children.value.under4),
          young: chf(children.value.under14),
          older: chf(children.value.from14),
          off: chf(childRebate.value),
        },
        children.source,
        childRebate.source,
      ),
    ]),
  ],
};

// Jura's figures for its reference page, read from packages/rules-ju (see ./shared.ts). Terms as the
// package prints them (rules-ju rubrics.ts, from the Jura return). Jura's communes are prepared for
// 2026 only: the table has no column for the year before.

import { AMOUNTS_2026 as A } from '../../../packages/rules-ju/src/2026/amounts.ts';
import { COMMUNES_2026 } from '../../../packages/rules-ju/src/2026/communes.ts';
import { STATE_RATE_2026 } from '../../../packages/rules-ju/src/2026/tariffs.ts';
import type { JuCommune } from '../../../packages/rules-ju/src/communes.ts';
import {
  type CantonFigures,
  cantonRate,
  chf,
  communeTable,
  debtInterest,
  deduction,
  distinct,
  family,
  limit,
  meals,
  medical,
  one,
  pct,
  pillar3a,
  TAX_YEAR,
  units,
} from './shared.ts';

/** The package keeps a quotité in hundredths (2.85 -> 285). */
const quotite = (hundredths: number) => units(hundredths * 100);

export const figures: CantonFigures = {
  code: 'JU',
  lang: 'fr',
  how: 'multiple',
  term: 'quotité communale',
  base: 'impôt simple',
  tax: 'impôts de l’État et de la commune',
  canton: {
    term: 'quotité de l’État',
    rates: [cantonRate(TAX_YEAR, STATE_RATE_2026, quotite)],
  },
  wide: [],
  communes: communeTable<JuCommune>({
    lang: 'fr',
    years: [
      {
        year: TAX_YEAR,
        table: { source: COMMUNES_2026.source, value: COMMUNES_2026.value.communes },
      },
    ],
    key: (c) => String(c.bfs),
    name: (c) => c.name,
    columns: [
      { label: { term: 'quotité communale' }, year: TAX_YEAR, cell: (c) => [quotite(c.rate)] },
      {
        label: { church: 'catholicOfCantonTax' },
        year: TAX_YEAR,
        cell: (c) => distinct(c.parts?.map((p) => p.catholic) ?? [c.catholic ?? null], pct),
      },
      {
        label: { church: 'reformedOfCantonTax' },
        year: TAX_YEAR,
        cell: () => [pct(COMMUNES_2026.value.reformed)],
      },
    ],
  }),
  deductions: [
    deduction('professional', 'Frais professionnels (formule 7)', [
      limit(
        'flatOrShare',
        {
          flat: chf(A.generalCosts.value),
          rate: pct(A.professionalFlat.value.rateBp),
          max: chf(A.professionalFlat.value.max),
        },
        A.generalCosts.source,
        A.professionalFlat.source,
      ),
    ]),
    deduction('meals', 'Frais de repas', [meals(A.meals)]),
    deduction('pillar3a', 'Prévoyance individuelle liée (pilier 3a)', [pillar3a(A.pillar3a)]),
    deduction('insurance', 'Primes d’assurances et intérêts de capitaux d’épargne', [
      family({
        value: {
          married: A.insurance.value.married,
          other: A.insurance.value.other,
          perChild: A.insurance.value.child,
        },
        source: A.insurance.source,
      }),
    ]),
    deduction('debtInterest', 'Intérêts passifs privés', [debtInterest(A.debtInterestExtra)]),
    deduction('childcare', 'Frais de garde', [one('perChildMax', A.childcare)]),
    deduction(
      'training',
      'Frais de formation, de perfectionnement et de reconversion professionnels',
      [one('atMost', A.training)],
    ),
    deduction('twoEarner', 'Activité professionnelle des deux conjoints', [
      one('twoEarnerMax', A.twoEarner),
    ]),
    deduction('party', 'Versements à un parti politique', [one('atMost', A.party)]),
    deduction('donations', 'Dons', [
      limit('donationsShare', { share: pct(A.donationsBp.value) }, A.donationsBp.source),
    ]),
    deduction('medical', 'Frais de maladie', [medical(A.medicalThresholdBp)]),
    deduction('child', 'Enfants à charge', [
      limit(
        'childFromThree',
        { each: chf(A.children.value.each), more: chf(A.children.value.eachFromThree) },
        A.children.source,
      ),
    ]),
  ],
};

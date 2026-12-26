// Thurgau's figures for its reference page, read from packages/rules-tg (see ./shared.ts). Terms as
// the package prints them (rules-tg rubrics.ts, from the law and the tax office's practice). Prepared
// for 2026 only: the table has no column for the year before. The multipliers are the federal
// calculator's: the canton's own table couldn't be had (docs/sources/tg/NOTES.md).

import { AMOUNTS_2026 as A } from '../../../packages/rules-tg/src/2026/amounts.ts';
import { COMMUNES_2026 } from '../../../packages/rules-tg/src/2026/communes.ts';
import { MULTIPLIER_2026 } from '../../../packages/rules-tg/src/2026/tariffs.ts';
import type { TgCommune } from '../../../packages/rules-tg/src/communes.ts';
import {
  type CantonFigures,
  cantonRate,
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
  pillar3a,
  shareMinMax,
  TAX_YEAR,
} from './shared.ts';

const { child, childcare, donations, travel } = A;

export const figures: CantonFigures = {
  code: 'TG',
  lang: 'de',
  how: 'percent',
  term: 'Steuerfuss',
  base: 'einfache Steuer',
  tax: 'Staats- und Gemeindesteuern',
  canton: { term: 'Steuerfuss', rates: [cantonRate(TAX_YEAR, MULTIPLIER_2026, pct)] },
  wide: [],
  communes: communeTable<TgCommune>({
    lang: 'de',
    years: [{ year: TAX_YEAR, table: COMMUNES_2026 }],
    key: (c) => String(c.bfs),
    name: (c) => c.name,
    columns: [
      // The political commune with its school communes.
      { label: { term: 'Steuerfuss' }, year: TAX_YEAR, cell: (c) => [pct(c.rate)] },
      { label: { church: 'reformed' }, year: TAX_YEAR, cell: (c) => [pct(c.reformed)] },
      { label: { church: 'catholic' }, year: TAX_YEAR, cell: (c) => [pct(c.catholic)] },
    ],
  }),
  deductions: [
    deduction('professional', 'Pauschalabzug übrige Berufskosten', [shareMinMax(A.otherFlat)]),
    deduction('commute', 'Fahrkosten zwischen Wohn- und Arbeitsstätte', [
      limit('perYear', { max: chf(travel.value.max) }, travel.source),
    ]),
    deduction('meals', 'Mehrkosten für Verpflegung', [meals(A.meals)]),
    deduction('pillar3a', 'Gebundene Selbstvorsorge (Säule 3a)', [pillar3a(A.pillar3a)]),
    deduction('insurance', 'Versicherungsprämien und Zinsen von Sparkapitalien', [
      family(A.insurance),
    ]),
    deduction('debtInterest', 'Private Schuldzinsen', [debtInterest(A.debtInterestExtra)]),
    deduction('childcare', 'Drittbetreuungskosten', [
      limit(
        'shareChildMax',
        { share: pct(childcare.value.shareBp), max: chf(childcare.value.max) },
        childcare.source,
      ),
    ]),
    deduction('training', 'Kosten der berufsorientierten Aus- und Weiterbildung', [
      one('perPersonMax', A.training),
    ]),
    deduction('party', 'Mitgliederbeiträge und Zuwendungen an politische Parteien', [
      one('atMost', A.party),
    ]),
    deduction('donations', 'Freiwillige Zuwendungen', [
      limit(
        'donationsOver',
        {
          over: chf(donations.value.over),
          max: chf(donations.value.max),
          share: pct(donations.value.shareBp),
        },
        donations.source,
      ),
    ]),
    deduction('medical', 'Krankheits- und Unfallkosten', [medical(A.medicalThresholdBp)]),
    deduction('child', 'Kinder- und Ausbildungsabzug', [
      limit(
        'childTraining',
        {
          base: chf(child.value.base),
          training: chf(child.value.training),
          older: chf(child.value.trainingFrom20),
        },
        child.source,
      ),
    ]),
    deduction('childTaxReduction', 'Steuergutschrift', [
      one('taxReduction', A.childCredit, 'amount'),
    ]),
  ],
};

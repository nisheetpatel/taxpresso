// Solothurn's figures for its reference page, read from packages/rules-so (see ./shared.ts). Terms
// as the package prints them (rules-so rubrics.ts, from the law and its ordinances). Prepared for
// 2026 only: the table has no column for the year before. The multipliers are the federal
// calculator's: the canton's own table couldn't be had (docs/sources/so/NOTES.md).

import { AMOUNTS_2026 as A } from '../../../packages/rules-so/src/2026/amounts.ts';
import { COMMUNES_2026 } from '../../../packages/rules-so/src/2026/communes.ts';
import { CANTONAL_RATE_2026 } from '../../../packages/rules-so/src/2026/tariffs.ts';
import type { SoCommune } from '../../../packages/rules-so/src/communes.ts';
import {
  type CantonFigures,
  cantonRate,
  communeTable,
  debtInterest,
  deduction,
  donations,
  family,
  meals,
  medical,
  one,
  pct,
  percent,
  pillar3a,
  shareMinMax,
  TAX_YEAR,
} from './shared.ts';

export const figures: CantonFigures = {
  code: 'SO',
  lang: 'de',
  how: 'percent',
  term: 'Steuerfuss',
  base: 'ganze Staatssteuer',
  tax: 'Staats- und Gemeindesteuern',
  canton: { term: 'Steuerfuss', rates: [cantonRate(TAX_YEAR, CANTONAL_RATE_2026, percent)] },
  wide: [],
  communes: communeTable<SoCommune>({
    lang: 'de',
    years: [{ year: TAX_YEAR, table: COMMUNES_2026 }],
    key: (c) => String(c.bfs),
    name: (c) => c.name,
    columns: [
      { label: { term: 'Steuerfuss' }, year: TAX_YEAR, cell: (c) => [pct(c.rateBp)] },
      { label: { church: 'reformed' }, year: TAX_YEAR, cell: (c) => [pct(c.church.reformed)] },
      { label: { church: 'catholic' }, year: TAX_YEAR, cell: (c) => [pct(c.church.catholic)] },
    ],
  }),
  deductions: [
    deduction('professional', 'Übrige Berufskosten', [shareMinMax(A.professionalFlat)]),
    deduction('commute', 'Fahrkosten zwischen Wohn- und Arbeitsstätte', [
      one('perYear', A.commuteMax),
    ]),
    deduction('meals', 'Mehrkosten für auswärtige Verpflegung', [meals(A.meals)]),
    deduction('pillar3a', 'Beiträge an die gebundene Selbstvorsorge (Säule 3a)', [
      pillar3a(A.pillar3a),
    ]),
    deduction('insurance', 'Versicherungsprämien und Zinsen von Sparkapitalien', [
      family(A.insurance),
    ]),
    deduction('debtInterest', 'Private Schuldzinsen', [debtInterest(A.debtInterestExtra)]),
    deduction('childcare', 'Kosten für die Drittbetreuung von Kindern', [
      one('perChildMax', A.childcare),
    ]),
    deduction('training', 'Kosten der berufsorientierten Aus- und Weiterbildung', [
      one('perPersonMax', A.trainingMax),
    ]),
    deduction('twoEarner', 'Abzug bei Erwerbstätigkeit beider Ehegatten', [
      one('twoEarnerMax', A.twoEarner),
    ]),
    deduction('party', 'Mitgliederbeiträge und Zuwendungen an politische Parteien', [
      one('atMost', A.partyMax),
    ]),
    deduction('donations', 'Freiwillige Leistungen an gemeinnützige Institutionen', [
      donations(A.donations),
    ]),
    deduction('medical', 'Krankheits- und Unfallkosten', [medical(A.medicalThresholdBp)]),
    deduction('child', 'Sozialabzug für Kinder', [one('child', A.child, 'amount')]),
  ],
};

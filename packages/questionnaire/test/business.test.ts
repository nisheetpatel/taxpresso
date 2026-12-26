// Self-employment, the simple case, in the cantons other than Geneva (packages/rules-ch, business/):
// the shared questions and documents, plain facts in four languages, each with an official page, and
// what the simple case leaves out said option by option.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Q from '../src/index.js';
import type { QuestionnaireFile } from '../src/index.js';

/** The cantons whose rules read a business (CantonRules.business; extension/test/business-cantons.test.ts). */
const BUSINESSES: string[] = [
  'ZH',
  'BE',
  'VD',
  'BS',
  'BL',
  'ZG',
  'LU',
  'SG',
  'FR',
  'TI',
  'AG',
  'JU',
  'NE',
  'VS',
  'SO',
  'TG',
];

const files = Object.entries(Q)
  .filter(([name, f]) => /^[a-z]{2}Questionnaire2026$/.test(name) && typeof f === 'function')
  .map(([name, f]) => [name.slice(0, 2).toUpperCase(), (f as () => QuestionnaireFile)()] as const)
  .filter(([canton]) => canton !== 'GE');
const official = new Set(
  (
    JSON.parse(
      readFileSync(new URL('../../../docs/sources/manifest.json', import.meta.url), 'utf8'),
    ) as { entries: { url: string }[] }
  ).entries.map((e) => e.url),
);
const SHARED = [
  'business_form',
  'business_year',
  'business_place',
  'business_special',
  'business_losses',
  'business_losses_icc',
  'business_losses_ifd',
];
const DOCUMENTS = ['business_accounts', 'avs_contributions'];
const self = (file: QuestionnaireFile) =>
  file.questions
    .find((q) => q.key === 'profile.income_sources')!
    .options!.find((o) => o.value === 'self_employment')!;

describe('self-employment in the questionnaires', () => {
  it.each(files.filter(([c]) => BUSINESSES.includes(c)))(
    '%s asks the shared questions',
    (canton, file) => {
      expect(self(file).notSupported).toBeUndefined();
      const ids = file.questions.map((q) => q.id);
      expect(ids.filter((id) => SHARED.includes(id))).toEqual(SHARED);
      expect(ids.indexOf('business_form')).toBeGreaterThan(ids.indexOf('income_sources'));
      const requirements = file.requirements.filter((r) => DOCUMENTS.includes(r.id));
      expect(requirements.map((r) => r.id)).toEqual(DOCUMENTS);
      // The canton's own page, on the business itself and on what is deducted from it.
      const own = [...file.questions, ...requirements].filter((q) =>
        ['business_form', 'business_losses', 'business_accounts', 'avs_contributions'].includes(
          q.id,
        ),
      );
      for (const q of own as { id: string; learnMore?: { url: string } }[]) {
        expect(q.learnMore!.url, `${canton} ${q.id}`).not.toMatch(/admin\.ch/);
      }
      for (const item of [
        ...file.questions.filter((q) => SHARED.includes(q.id)),
        ...requirements,
      ] as { id: string; explain?: object; learnMore?: { url: string; label: object } }[]) {
        expect(Object.keys(item.explain ?? {}).sort(), item.id).toEqual(['de', 'en', 'fr', 'it']);
        expect(Object.keys(item.learnMore!.label).sort(), item.id).toEqual([
          'de',
          'en',
          'fr',
          'it',
        ]);
        expect(official, item.id).toContain(item.learnMore!.url.replace(/#page=\d+$/, ''));
        expect(JSON.stringify(item), item.id).not.toMatch(/—/);
      }
      const said = file.questions
        .filter((q) => SHARED.includes(q.id))
        .flatMap((q) => (q.options ?? []).filter((o) => o.notSupported).map((o) => o.value));
      expect(said).toEqual([
        'partnership',
        ...['no_closing', 'two_closings', 'stopped'],
        ...['other_commune', 'outside_canton'],
        ...['real_estate', 'vat', 'transfer', 'reserves', 'method_change', 'own_pension'],
        ...['spouse_works', 'private_costs', 'avs_provision', 'participations', 'farm', 'several'],
      ]);
    },
  );
});

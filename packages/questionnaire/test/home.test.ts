// The home its owners live in, in the cantons other than Geneva (packages/rules-ch, property/home.ts):
// the shared questions and documents, plain facts in four languages, each with an official page, and
// what the simple case leaves out said option by option. A canton without rules for it says real
// estate isn't supported, and asks nothing.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as Q from '../src/index.js';
import type { QuestionnaireFile } from '../src/index.js';

/** The cantons whose rules compute the home (CantonRules.home; extension/test/home-cantons.test.ts). */
const HOMES = [
  'ZH',
  'VD',
  'BE',
  'AG',
  'SG',
  'LU',
  'BL',
  'BS',
  'ZG',
  'FR',
  'TI',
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
  'swiss_property',
  'swiss_property_owner',
  'swiss_property_built',
  'swiss_property_special',
  'swiss_property_loan',
];
const DOCUMENTS = [
  'property_values_home',
  'property_upkeep_house',
  'property_upkeep_flat',
  'property_mortgage',
];

describe('the home its owners live in, in the questionnaires', () => {
  it.each(files.filter(([c]) => HOMES.includes(c)))('%s asks the shared questions', (_, file) => {
    const special = file.questions.find((q) => q.key === 'profile.special')!;
    expect(special.options!.find((o) => o.value === 'real_estate')!.notSupported).toBeUndefined();
    const ids = file.questions.map((q) => q.id);
    expect(ids.filter((id) => SHARED.includes(id))).toEqual(SHARED);
    // After the situation that leads to them.
    expect(ids.indexOf('swiss_property')).toBeGreaterThan(ids.indexOf('special'));
    const requirements = file.requirements.filter((r) => DOCUMENTS.includes(r.id));
    expect(requirements.map((r) => r.id)).toEqual(DOCUMENTS);
    for (const item of [
      ...file.questions.filter((q) => SHARED.includes(q.id)),
      ...requirements,
    ] as { id: string; explain?: object; learnMore?: { url: string; label: object } }[]) {
      expect(Object.keys(item.explain ?? {}).sort(), item.id).toEqual(['de', 'en', 'fr', 'it']);
      expect(Object.keys(item.learnMore!.label).sort(), item.id).toEqual(['de', 'en', 'fr', 'it']);
      expect(official, item.id).toContain(item.learnMore!.url.replace(/#page=\d+$/, ''));
      expect(JSON.stringify(item), item.id).not.toMatch(/—/);
    }
    // No money question: the figures come from the documents.
    for (const q of file.questions.filter((x) => x.key.startsWith('profile.swiss_property'))) {
      expect(q.type, q.id).not.toBe('money');
    }
    const said = file.questions
      .filter((q) => SHARED.includes(q.id))
      .flatMap((q) => (q.options ?? []).filter((o) => o.notSupported).map((o) => o.value));
    expect(said).toEqual([
      ...['let', 'other_canton', 'several', 'abroad', 'other'],
      'others',
      ...['moved', 'part_let', 'business', 'works', 'carried', 'usufruct', 'leasehold'],
    ]);
  });

  // Every canton of today has the rules: this holds for the next one, until its own are written.
  it('is said not to be supported in a canton without rules for it', () => {
    for (const [canton, file] of files.filter(([c]) => !HOMES.includes(c))) {
      const special = file.questions.find((q) => q.key === 'profile.special')!;
      expect(
        special.options!.find((o) => o.value === 'real_estate')!.notSupported?.en,
        canton,
      ).toBeTruthy();
      expect(
        file.questions.some((q) => q.key.startsWith('profile.swiss_property')),
        canton,
      ).toBe(false);
    }
  });
});

// A lump sum from the 2nd pillar or pillar 3a in the questionnaires of the cantons other than Geneva
// (data/ch/2026/lump-sums.yaml): one question for each person, only once they say they received one,
// and the attestation of each, with the canton's own page. Geneva's are in ./questionnaire.test.ts.
import { readFileSync } from 'node:fs';
import { Ledger } from '@taxpresso/ledger';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { communeOptions, tiKeys } from '@taxpresso/rules-ti';
import { communeOptions as valaisCommunes, vsKeys } from '@taxpresso/rules-vs';
import { describe, expect, it } from 'vitest';
import * as Q from '../src/index.js';
import {
  QuestionnaireEngine,
  tiQuestionnaire2026,
  vsQuestionnaire2026,
  type QuestionnaireFile,
} from '../src/index.js';

const files = Object.entries(Q)
  .filter(([name, f]) => /^[a-z]{2}Questionnaire2026$/.test(name) && typeof f === 'function')
  .map(([name, f]) => [name.slice(0, 2).toUpperCase(), (f as () => QuestionnaireFile)()] as const)
  .filter(([canton]) => canton !== 'GE');
/** The addresses of a canton's own official documents. */
const official = (canton: string) => {
  const path = `../../../docs/sources/${canton.toLowerCase()}/manifest.json`;
  const raw = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as
    { url: string }[] | { entries: { url: string }[] };
  return new Set((Array.isArray(raw) ? raw : raw.entries).map((e) => e.url));
};
const ATTESTATIONS = ['lpp_capital', 'pillar3a_capital'];

describe('a lump sum from the 2nd pillar or pillar 3a in the questionnaires', () => {
  it('is asked in every canton but Geneva', () => {
    expect(files.map(([c]) => c).sort()).toEqual(
      [
        'AG',
        'BE',
        'BL',
        'BS',
        'FR',
        'JU',
        'NE',
        'VS',
        'LU',
        'SG',
        'TI',
        'VD',
        'ZG',
        'ZH',
        'SO',
        'TG',
      ].sort(),
    );
  });

  it.each(files)('%s asks who received which, right after "anything else"', (canton, file) => {
    const special = file.questions.find((q) => q.id === 'special')!;
    const option = special.options!.find((o) => o.value === 'pension_capital')!;
    expect(option.notSupported).toBeUndefined();
    const ids = file.questions.map((q) => q.id);
    expect(ids.indexOf('pension_capital')).toBe(ids.indexOf('special') + 1);
    const question = file.questions.find((q) => q.id === 'pension_capital')!;
    expect(question).toMatchObject({ key: 'profile.pension_capital', perPerson: true });
    expect(question.options!.map((o) => o.value)).toEqual(['pillar2', 'pillar3a']);
    // It comes only when they said so: an estimate needs nothing for it.
    expect(question.assume).toBeUndefined();

    const attestations = file.requirements.filter((r) => ATTESTATIONS.includes(r.id));
    expect(attestations.map((r) => r.id)).toEqual(ATTESTATIONS);
    const urls = official(canton);
    for (const item of [question, ...attestations]) {
      const url = item.learnMore!.url.replace(/#page=\d+$/, '');
      expect(urls, `${canton} ${item.id}`).toContain(url);
      for (const lang of ['en', 'fr', 'de', 'it'] as const) {
        expect(item.learnMore!.label[lang], `${canton} ${item.id} ${lang}`).toBeTruthy();
        expect(item.explain?.[lang], `${canton} ${item.id} ${lang}`).toBeTruthy();
      }
      expect(JSON.stringify(item), `${canton} ${item.id}`).not.toMatch(/[\u2013\u2014]|Claude/);
    }
    for (const r of attestations) {
      expect(r.source, `${canton} ${r.id}`).toMatch(new RegExp(`\\b${canton.toLowerCase()}-`));
    }
  });
});

describe.each([
  ['TI', tiQuestionnaire2026, tiKeys(2026), communeOptions(2026)],
  ['VS', vsQuestionnaire2026, vsKeys(2026), valaisCommunes(2026)],
] as const)('what %s asks besides', (canton, questionnaire, keys, communes) => {
  const KEYS = { ...KEYS_CANTON_2026, ...keys };
  const slots = (answers: Record<string, unknown>) => {
    const e = new QuestionnaireEngine(questionnaire(), KEYS, communes);
    const ledger = new Ledger(2026, KEYS);
    for (const [id, value] of Object.entries(answers))
      e.answer(ledger, id, value, { method: 'user' });
    return e.snapshot(ledger).slots.map((s) => s.id);
  };
  const COUPLE = { canton, civil_status: 'married', special: ['pension_capital'] };

  it('is the age and the column of its annuity table, for a person with a lump sum', () => {
    const asked = slots({
      ...COUPLE,
      'pension_capital:p1': [],
      'pension_capital:p2': ['pillar3a'],
    });
    expect(asked).toEqual(expect.arrayContaining(['capital_age:p2', 'capital_column:p2']));
    expect(asked).not.toContain('capital_age:p1');
    expect(asked).not.toContain('capital_column:p1');
    expect(slots({ ...COUPLE, special: [] }).filter((s) => s.includes('capital'))).toEqual([]);
  });
});

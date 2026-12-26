// A question reaches the assistant in English and in its canton's own language, whose words are on
// the official form: German in Lucerne, Italian in Ticino, never French there. Before the canton is
// known, in English only.
import { describe, expect, it } from 'vitest';
import { connect } from './source-tax-households.js';

const FIRST = { de: 'Zivilstand', fr: 'état civil', it: 'stato civile' } as const;
const CANTONS = {
  GE: 'fr',
  VD: 'fr',
  FR: 'fr',
  NE: 'fr',
  VS: 'fr',
  ZH: 'de',
  BE: 'de',
  AG: 'de',
  ZG: 'de',
  BS: 'de',
  BL: 'de',
  SG: 'de',
  LU: 'de',
  SO: 'de',
  TI: 'it',
  JU: 'fr',
  TG: 'de',
} as const;
type Question = { id: string; text: Record<string, string>; options?: Record<string, unknown>[] };

describe('the languages of a question', () => {
  it.each(Object.entries(CANTONS))('in %s: English and %s', async (canton, lang) => {
    const { call } = await connect();
    await call('answer_question', { id: 'canton', value: canton });
    const next = await call('next_questions');
    const q = (next.structured.questions as Question[]).find((x) => x.id === 'civil_status')!;
    expect(q.text[lang]).toContain(FIRST[lang]);
    expect(Object.keys(q.text).sort()).toEqual(['en', lang].sort());
    expect(Object.keys(q.options![0]!).sort()).toEqual(
      ['en', lang, 'notSupported', 'value'].sort(),
    );
    expect(next.text).toContain(`[civil_status] What was your civil status`);
    expect(next.text).toContain(`${lang.toUpperCase()}: `);
    for (const other of ['fr', 'de', 'it'] as const)
      if (other !== lang) expect(next.text, other).not.toContain(`\n${other.toUpperCase()}: `);
  });

  it('before the canton is known: English only', async () => {
    const { call } = await connect();
    const next = await call('next_questions');
    const [q] = next.structured.questions as Question[];
    expect(q!.id).toBe('canton');
    expect(Object.keys(q!.text)).toEqual(['en']);
    expect(next.text).not.toMatch(/\n(FR|DE|IT): /);
  });
});

// The questions on the ordinary assessment after tax at source (NOV, TOU), the same in every canton
// but Geneva, which has its own: whether it is in place from an earlier year, asked about the year
// and not about a form received, and whether someone is back at source after an ordinary assessment.
// Neither is asked where the other answers settle it. Synthetic answers only.
import { type KeyRegistry, Ledger } from '@taxpresso/ledger';
import { agKeys, communeOptions as agCommunes } from '@taxpresso/rules-ag';
import { bernKeys, communeOptions as beCommunes } from '@taxpresso/rules-be';
import { blKeys, communeOptions as blCommunes } from '@taxpresso/rules-bl';
import { bsKeys, communeOptions as bsCommunes } from '@taxpresso/rules-bs';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { frKeys, communeOptions as frCommunes } from '@taxpresso/rules-fr';
import { COMMUNES_2026, KEYS_2026 } from '@taxpresso/rules-ge';
import { communeOptions as juCommunes, juKeys } from '@taxpresso/rules-ju';
import { luKeys, communeOptions as luCommunes } from '@taxpresso/rules-lu';
import { neKeys, communeOptions as neCommunes } from '@taxpresso/rules-ne';
import { sgKeys, communeOptions as sgCommunes } from '@taxpresso/rules-sg';
import { tgKeys, communeOptions as tgCommunes } from '@taxpresso/rules-tg';
import { tiKeys, communeOptions as tiCommunes } from '@taxpresso/rules-ti';
import { vaudKeys, communeOptions as vdCommunes } from '@taxpresso/rules-vd';
import { vsKeys, communeOptions as vsCommunes } from '@taxpresso/rules-vs';
import { soKeys, communeOptions as soCommunes } from '@taxpresso/rules-so';
import { zgKeys, communeOptions as zgCommunes } from '@taxpresso/rules-zg';
import { zurichKeys, communeOptions as zhCommunes } from '@taxpresso/rules-zh';
import { describe, expect, it } from 'vitest';
import {
  agQuestionnaire2026,
  beQuestionnaire2026,
  blQuestionnaire2026,
  bsQuestionnaire2026,
  frQuestionnaire2026,
  geQuestionnaire,
  juQuestionnaire2026,
  luQuestionnaire2026,
  neQuestionnaire2026,
  QuestionnaireEngine,
  type QuestionnaireFile,
  sgQuestionnaire2026,
  soQuestionnaire2026,
  tgQuestionnaire2026,
  tiQuestionnaire2026,
  vdQuestionnaire2026,
  vsQuestionnaire2026,
  zgQuestionnaire2026,
  zhQuestionnaire2026,
} from '../src/index.js';

type Keys = ConstructorParameters<typeof QuestionnaireEngine>[1];
type Communes = ConstructorParameters<typeof QuestionnaireEngine>[2];
const FILES: [string, () => QuestionnaireFile, number, Keys, Communes][] = [
  ['AG', agQuestionnaire2026, 2026, agKeys(2026), agCommunes(2026)],
  ['VS', vsQuestionnaire2026, 2026, vsKeys(2026), vsCommunes(2026)],
  ['SO', soQuestionnaire2026, 2026, soKeys(2026), soCommunes(2026)],
  ['BE', beQuestionnaire2026, 2026, bernKeys(2026), beCommunes(2026)],
  ['BL', blQuestionnaire2026, 2026, blKeys(2026), blCommunes(2026)],
  ['BS', bsQuestionnaire2026, 2026, bsKeys(2026), bsCommunes(2026)],
  ['FR', frQuestionnaire2026, 2026, frKeys(2026), frCommunes(2026)],
  ['JU', juQuestionnaire2026, 2026, juKeys(2026), juCommunes(2026)],
  ['LU', luQuestionnaire2026, 2026, luKeys(2026), luCommunes(2026)],
  ['NE', neQuestionnaire2026, 2026, neKeys(2026), neCommunes(2026)],
  ['SG', sgQuestionnaire2026, 2026, sgKeys(2026), sgCommunes(2026)],
  ['TG', tgQuestionnaire2026, 2026, tgKeys(2026), tgCommunes(2026)],
  ['TI', tiQuestionnaire2026, 2026, tiKeys(2026), tiCommunes(2026)],
  ['VD', vdQuestionnaire2026, 2026, vaudKeys(2026), vdCommunes(2026)],
  ['ZG', zgQuestionnaire2026, 2026, zgKeys(2026), zgCommunes(2026)],
  ['ZH', zhQuestionnaire2026, 2026, zurichKeys(2026), zhCommunes(2026)],
  ['GE', () => geQuestionnaire(2026), 2026, KEYS_2026, COMMUNES_2026],
  ['GE', () => geQuestionnaire(2025), 2025, KEYS_2026, COMMUNES_2026],
];
const USER = { method: 'user' } as const;

describe.each(FILES)('the ordinary assessment in %s', (canton, file, year, own, communes) => {
  const keys: KeyRegistry = { ...KEYS_CANTON_2026, ...own };
  const engine = new QuestionnaireEngine(file(), keys, communes);
  const question = (id: string) => file().questions.find((q) => q.id === id)!;
  /** What the answers make of a question: asked, worked out, or not there. */
  const read = (answers: Record<string, unknown>, id: string) => {
    const ledger = new Ledger(year, keys);
    for (const [key, value] of Object.entries(answers)) {
      ledger.append({
        key,
        person: keys[key]?.perPerson ? 'p1' : 'household',
        value: value as string,
        status: 'stated',
        source: USER,
      });
    }
    const snap = engine.snapshot(ledger);
    const slot = [...snap.all, ...snap.derived].find((s) => s.question.id === id);
    return { slot, asked: snap.slots.some((s) => s.question.id === id), derived: slot?.derived };
  };
  const AT_SOURCE = {
    'profile.canton': canton,
    'profile.children_count': 0,
    'profile.income_sources': ['salary'],
    'profile.residence': 'permit_other',
    ...(canton === 'GE' ? { 'profile.employer_in_switzerland': true } : {}),
  };

  it('asks about the earlier year itself, whenever its return comes', () => {
    const q = question('tou');
    const text = q.text as Record<'p1' | 'p2', Record<string, string>>;
    for (const lang of ['en', 'fr', 'de', 'it']) {
      for (const p of ['p1', 'p2'] as const) {
        expect(text[p][lang], lang).toContain(String(year - 1));
        expect(text[p][lang], lang).not.toMatch(/before|avant|\bvor\b|prima/i);
      }
      const help = (q.help as Record<string, string>)[lang]!;
      expect(help, lang).toMatch(/120.000/);
      expect(help, lang).toContain(String(year));
    }
    // Someone who had a C permit and lost it has the ordinary assessment in place too.
    expect((q.help as { en: string }).en).toMatch(/C permit/);
  });

  it('starts anew for someone who arrived from abroad in the year', () => {
    const { asked, derived, slot } = read(
      { ...AT_SOURCE, 'profile.civil_status': 'single', 'profile.moved': 'from_abroad' },
      'tou',
    );
    expect(asked).toBe(false);
    expect(slot?.value).toBe('no');
    expect(derived?.source).toMatch(/ch-na-law-lifd|ge-na-law-lisp/);
    expect(
      read({ ...AT_SOURCE, 'profile.civil_status': 'single', 'profile.moved': 'no' }, 'tou').asked,
    ).toBe(true);
  });

  it('asks who is separated, divorced or widowed whether they were taxed ordinarily before', () => {
    for (const status of ['separated', 'divorced', 'widowed']) {
      const answers = { ...AT_SOURCE, 'profile.civil_status': status };
      expect(read(answers, 'back_to_source').asked, status).toBe(true);
      expect(read({ ...answers, 'profile.residence': 'swiss' }, 'back_to_source').asked).toBe(
        false,
      );
      // Yes settles the other question: the ordinary assessment goes on.
      const yes = read({ ...answers, 'profile.back_to_source': true }, 'tou');
      expect(yes.asked, status).toBe(false);
      expect(yes.slot?.value, status).toBe('already');
      const no = read({ ...answers, 'profile.back_to_source': false }, 'tou');
      expect(no.asked, status).toBe(true);
    }
    for (const status of ['single', 'married']) {
      expect(
        read({ ...AT_SOURCE, 'profile.civil_status': status }, 'back_to_source').asked,
        status,
      ).toBe(false);
    }
  });
});

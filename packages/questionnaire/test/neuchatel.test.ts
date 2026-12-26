// The Neuchâtel questionnaire (data/ne/2026/questionnaire.yaml): in step with Neuchâtel's keys and
// communes (packages/rules-ne), every text in English, French, German and Italian, every page an
// official one, and the questions only Neuchâtel asks (each child's age band and childcare, the
// commune and the move) only where they apply. Synthetic answers only.
import { readFileSync } from 'node:fs';
import { Ledger } from '@taxpresso/ledger';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { communeOptions, neKeys } from '@taxpresso/rules-ne';
import { describe, expect, it } from 'vitest';
import {
  NBSP,
  neQuestionnaire2026,
  QuestionnaireEngine,
  QuestionnaireError,
  sharedQuestionnaire2026,
} from '../src/index.js';

const KEYS = { ...KEYS_CANTON_2026, ...neKeys(2026) };
const engine = () => new QuestionnaireEngine(neQuestionnaire2026(), KEYS, communeOptions(2026));
const USER = { method: 'user' } as const;

function walk(e: QuestionnaireEngine, ledger: Ledger, answers: Record<string, unknown>): string[] {
  const asked: string[] = [];
  for (;;) {
    const slot = e.next(e.snapshot(ledger));
    if (!slot || !(slot.id in answers)) return asked;
    asked.push(slot.id);
    e.answer(ledger, slot.id, answers[slot.id], USER);
  }
}

const slotIds = (e: QuestionnaireEngine, ledger: Ledger) =>
  e.snapshot(ledger).slots.map((s) => s.id);

const urls = (path: string): Set<string> => {
  const raw = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as
    { url: string }[] | { entries: { url: string }[] };
  return new Set((Array.isArray(raw) ? raw : raw.entries).map((e) => e.url));
};
const NE_URLS = urls('../../../docs/sources/ne/manifest.json');
const ALL_URLS = urls('../../../docs/sources/manifest.json');
/** Tax at source, asked in every canton (data/ch/2026/source-tax.yaml). */
const SOURCE_TAX = ['back_to_source', 'tou', 'lives_with_other_parent', 'parent_earns_more'];
/** A business's shared questions on the federal law (data/ch/2026/self-employment.yaml). */
const BUSINESS = ['business_year', 'business_place', 'business_special', 'business_losses_ifd'];
/** The questions every canton shares with a federal page. */
const FEDERAL = new Set(['canton', 'residence', ...SOURCE_TAX, ...BUSINESS]);
const GUIDE =
  'https://www.ne.ch/sites/default/files/2025-10/SCCO_I754_InstructionsGenerales_PP.pdf';

/** A single employee in Neuchâtel (synthetic). */
const SINGLE_IN_NEUCHATEL = {
  canton: 'NE',
  civil_status: 'single',
  children: 0,
  commune: 'Neuchâtel',
  moved: 'no',
  'income_sources:p1': ['salary'],
  'employers:p1': 1,
  'residence:p1': 'swiss',
  'commute:p1': 'public_transport',
  'commute_transit_cost:p1': 900,
  'meal_days:p1': 200,
  banks: 1,
  crypto: false,
  'pillar3a:p1': true,
  'lpp_buyin:p1': false,
  payments: [],
  special: [],
};

describe('Neuchâtel questionnaire 2026', () => {
  it('matches Neuchâtel’s 2026 keys and communes exactly (the key-drift check)', () => {
    expect(engine().check()).toEqual([]);
    expect(communeOptions(2026)).toHaveLength(24);
    const file = neQuestionnaire2026();
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('child_age_band').map((o) => o.value)).toEqual(['under4', 'under14', 'from14']);
    expect(options('moved').map((o) => o.value)).toEqual([
      'no',
      'within_ne',
      'from_other_canton',
      'from_abroad',
      'leaving_switzerland',
    ]);
  });

  it('takes the questions every canton shares, in the order of the return', () => {
    const file = neQuestionnaire2026();
    // The home its owners live in is ./home.test.ts's, a business ./business.test.ts's, a lump sum
    // ./lump-sums.test.ts's, tax at source ./source-tax.test.ts's.
    const ids = file.questions
      .map((q) => q.id)
      .filter((id) => !/^(swiss_property|business_|pension_capital|capital_)/.test(id))
      .filter((id) => !SOURCE_TAX.includes(id) && !/^(arrival|departure)_date$/.test(id));
    expect(ids).toEqual([
      'canton',
      'civil_status',
      'children',
      'children_custody',
      'child_support',
      'child_age',
      'child_age_band',
      'childcare',
      'child_care',
      'commune',
      'moved',
      'income_sources',
      'employers',
      'residence',
      'taxed_at_source',
      'commute',
      'commute_transit_cost',
      'commute_transit_usable',
      'commute_transit_equivalent',
      'commute_distance',
      'commute_drive_days',
      'meal_days',
      'banks',
      'crypto',
      'pillar3a',
      'lpp_buyin',
      'payments',
      'special',
    ]);
    const shared = new Set(sharedQuestionnaire2026().questions.map((q) => q.id));
    expect(ids.filter((id) => !shared.has(id))).toEqual([
      'child_age_band',
      'child_care',
      'commune',
      'moved',
    ]);
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('commute').map((o) => o.value)).not.toContain('public_transport_long');
    expect(options('commute_transit_usable').map((o) => o.value)).toEqual(['yes', 'no']);
    // The churches' contribution is voluntary: no church is asked for, in any question.
    expect(ids.filter((id) => /church|parish/.test(id))).toEqual([]);
    // The premiums are deducted as paid, up to a maximum (6.8): their attestation is asked for.
    expect(file.requirements.map((r) => r.id)).toContain('health_premiums');
    expect(file.place).toEqual({
      en: 'Neuchâtel',
      fr: 'Neuchâtel',
      de: 'Neuenburg',
      it: 'Neuchâtel',
    });
  });

  it('says everything in English, French, German and Italian, with an official page', () => {
    const file = neQuestionnaire2026();
    const missing: string[] = [];
    const missingIt: string[] = [];
    const visit = (v: unknown, where: string): void => {
      if (Array.isArray(v)) return v.forEach((x, i) => visit(x, `${where}[${i}]`));
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.en === 'string' && typeof o.fr === 'string') {
          if (typeof o.de !== 'string' || !o.de) missing.push(where);
          if (typeof o.it !== 'string' || !o.it) missingIt.push(where);
          return;
        }
        for (const [k, x] of Object.entries(o)) visit(x, `${where}.${k}`);
      }
    };
    visit(file, 'ne');
    expect(missing).toEqual([]);
    expect(missingIt).toEqual([]);
    const all = JSON.stringify(file);
    expect(all).not.toMatch(/[—–ß]|undefined/);
    expect(JSON.stringify(file.questions.map((q) => [q.text, q.explain]))).not.toMatch(
      /CHF|Fr\.|franc/i,
    );
    for (const item of [...file.questions, ...file.requirements]) {
      expect(item.explain?.de, item.id).toBeTruthy();
      const { url, label } = item.learnMore!;
      // Neuchâtel's own documents; the canton question keeps its federal page (shared).
      expect(FEDERAL.has(item.id) ? ALL_URLS : NE_URLS, item.id).toContain(
        url.replace(/#page=\d+$/, ''),
      );
      // A page of the guide is named by the page the link opens.
      if (url.startsWith(`${GUIDE}#page=`)) {
        const page = url.slice(`${GUIDE}#page=`.length);
        expect(label.en, item.id).toMatch(new RegExp(`^Neuchâtel tax guide 2025, p\\. ${page}: `));
        expect(label.fr, item.id).toMatch(
          new RegExp(`^Instructions générales 2025, p\\. ${page}${NBSP}: `),
        );
        expect(label.de, item.id).toMatch(new RegExp(`^Wegleitung Neuenburg 2025, S\\. ${page}: `));
        expect(label.it, item.id).toMatch(
          new RegExp(`^Guida fiscale di Neuchâtel 2025, p\\. ${page}: `),
        );
      }
    }
    for (const r of file.requirements) {
      expect(r.source, r.id).toMatch(
        /^ne-2025-guide-instructions-generales-pp p\. \d+(, p\. \d+)*$/,
      );
    }
    const de = JSON.stringify(file.questions.map((q) => [q.text, q.help, q.explain]));
    expect(de).not.toMatch(/\b(Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihnen|Sie haben|haben Sie)\b/);
    expect(file.notSupported.en).toMatch(/Clic&Tax/);
    expect(file.notSupported.de).toMatch(/Clic&Tax/);
  });

  it('asks a single employee in Neuchâtel 17 questions, then lists what is missing', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    const asked = walk(e, ledger, SINGLE_IN_NEUCHATEL);
    expect(asked).toEqual(Object.keys(SINGLE_IN_NEUCHATEL));
    expect(asked).toHaveLength(17);
    expect(ledger.get('profile.commune')?.value).toBe('6458');
    const snap = e.snapshot(ledger);
    expect(e.next(snap)).toBeUndefined();
    expect(e.notSupported(snap)).toEqual([]);
    expect(e.chips(snap, 'en')).toEqual([
      'Neuchâtel',
      'Single',
      'No children',
      'Neuchâtel',
      '1 employer',
      '1 bank',
      'Pays into 3a',
    ]);
    expect(e.requirements(snap, []).map((r) => [r.id, r.source])).toEqual([
      ['salary_certificate:p1', 'ne-2025-guide-instructions-generales-pp p. 16'],
      ['pillar3a:p1', 'ne-2025-guide-instructions-generales-pp p. 35'],
      ['health_premiums:p1', 'ne-2025-guide-instructions-generales-pp p. 41'],
      ['banks', 'ne-2025-guide-instructions-generales-pp p. 21'],
    ]);
  });

  it('finds a commune by its name, accents and case aside, and refuses another canton’s', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'NE', civil_status: 'married', children: 0 });
    for (const [said, bfs] of [
      ['la chaux-de-fonds', '6421'],
      ['LE LOCLE', '6436'],
      ['Neuenburg', '6458'],
      ['Val de Ruz', '6487'],
    ] as const) {
      e.answer(ledger, 'commune', said, USER);
      expect(ledger.get('profile.commune')?.value, said).toBe(bfs);
    }
    expect(() => e.answer(ledger, 'commune', 'Lausanne', USER)).toThrow(QuestionnaireError);
  });

  it('asks each child’s age, and the childcare per child only with several', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'NE',
      civil_status: 'married',
      children: 3,
      children_custody: 'with_household',
    });
    let snap = e.snapshot(ledger);
    expect(snap.slots.filter((s) => s.question.id === 'child_age').map((s) => s.id)).toEqual([
      'child_age:child1',
      'child_age:child2',
      'child_age:child3',
    ]);
    const second = snap.slots.find((s) => s.id === 'child_age:child2')!;
    for (const lang of ['en', 'fr', 'de', 'it'] as const) {
      const r = e.render(second, snap, lang);
      expect(JSON.stringify([r.text, r.help, r.explain, r.who])).not.toMatch(/\{n\}/);
    }
    // The band is each child's age on 31 December: 20, 9 and 3; and 4 and 14 at the limits.
    e.answer(ledger, 'child_age:child1', 20, USER);
    e.answer(ledger, 'child_age:child2', 9, USER);
    e.answer(ledger, 'child_age:child3', 3, USER);
    const band = (n: number) => e.snapshot(ledger).answers.get(`ne.child_age|child${n}`);
    expect([band(1), band(2), band(3)]).toEqual(['from14', 'under14', 'under4']);
    e.answer(ledger, 'child_age:child1', 14, USER);
    e.answer(ledger, 'child_age:child2', 13, USER);
    e.answer(ledger, 'child_age:child3', 4, USER);
    expect([band(1), band(2), band(3)]).toEqual(['from14', 'under14', 'under14']);
    e.answer(ledger, 'childcare', 'creche_or_daycare', USER);
    snap = e.snapshot(ledger);
    expect(snap.slots.filter((s) => s.question.id === 'child_care')).toHaveLength(3);
    e.answer(ledger, 'child_care:child2', "9'000", USER);
    expect(ledger.get('ne.child_care', 'child2')?.value).toBe(900_000);
    // One child: the invoices' total is that child's, not asked.
    e.answer(ledger, 'children', 1, USER);
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_care'))).toEqual([]);
    // Children mostly with the other parent: nothing asked about them.
    e.answer(ledger, 'children_custody', 'elsewhere', USER);
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_'))).toEqual([]);
  });

  it('says plainly what Neuchâtel doesn’t cover yet', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'NE',
      civil_status: 'divorced',
      children: 1,
      children_custody: 'shared',
      child_support: 'none_i_earn_more',
      'child_age:child1': 9,
      childcare: 'none',
      commune: 'Le Locle',
      moved: 'within_ne',
    });
    expect(e.notSupported(e.snapshot(ledger)).map((n) => n.what.de)).toEqual([
      'Ein Umzug zwischen Neuenburger Gemeinden während des Jahres (die Gemeindesteuer wird zwischen ihnen aufgeteilt)',
    ]);
    expect(e.notSupportedMessage('en')).toMatch(/Clic&Tax/);
    // A move from another canton is supported: Neuchâtel taxes the whole year.
    e.answer(ledger, 'moved', 'from_other_canton', USER);
    expect(e.notSupported(e.snapshot(ledger)).map((n) => n.slotId)).not.toContain('moved');
    expect(() => e.answer(ledger, 'moved', 'within_fr', USER)).toThrow(QuestionnaireError);
  });
});

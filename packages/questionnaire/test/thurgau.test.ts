// The Thurgau questionnaire (data/tg/2026/questionnaire.yaml): in step with Thurgau's keys and
// communes (packages/rules-tg), every text in English, French, German and Italian, every page an
// official one, and the questions only Thurgau asks (whose children they are in shared custody, a
// child in training, the childcare, the commune, the move, the church and the AHV age) only where
// they apply. Synthetic answers only.
import { readFileSync } from 'node:fs';
import { Ledger } from '@taxpresso/ledger';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { communeOptions, tgKeys } from '@taxpresso/rules-tg';
import { describe, expect, it } from 'vitest';
import {
  QuestionnaireEngine,
  QuestionnaireError,
  sharedQuestionnaire2026,
  tgQuestionnaire2026,
} from '../src/index.js';

const KEYS = { ...KEYS_CANTON_2026, ...tgKeys(2026) };
const engine = () => new QuestionnaireEngine(tgQuestionnaire2026(), KEYS, communeOptions(2026));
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
const TG_URLS = urls('../../../docs/sources/tg/manifest.json');
const ALL_URLS = urls('../../../docs/sources/manifest.json');
/** Tax at source, asked in every canton (data/ch/2026/source-tax.yaml). */
const SOURCE_TAX = ['back_to_source', 'tou', 'lives_with_other_parent', 'parent_earns_more'];
/** A business's shared questions on the federal law (data/ch/2026/self-employment.yaml). */
const BUSINESS = ['business_year', 'business_place', 'business_special', 'business_losses_ifd'];
/** The questions every canton shares with a federal page. */
const FEDERAL = new Set(['canton', 'residence', ...SOURCE_TAX, ...BUSINESS]);

/** A single employee in Frauenfeld (synthetic). */
const SINGLE_IN_FRAUENFELD = {
  canton: 'TG',
  civil_status: 'single',
  children: 0,
  commune: 'Frauenfeld',
  moved: 'no',
  'church:p1': 'none',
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

describe('Thurgau questionnaire 2026', () => {
  it('matches Thurgau’s 2026 keys and communes exactly (the key-drift check)', () => {
    expect(engine().check()).toEqual([]);
    expect(communeOptions(2026)).toHaveLength(80);
    const file = tgQuestionnaire2026();
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('church').map((o) => o.value)).toEqual(['reformed', 'catholic', 'none']);
    expect(options('moved').map((o) => o.value)).toEqual([
      'no',
      'within_tg',
      'from_other_canton',
      'from_abroad',
      'leaving_switzerland',
    ]);
  });

  it('takes the questions every canton shares, and adds Thurgau’s own', () => {
    const file = tgQuestionnaire2026();
    // The home its owners live in is ./home.test.ts's, a business ./business.test.ts's, a lump sum
    // ./lump-sums.test.ts's, tax at source ./source-tax.test.ts's.
    const ids = file.questions
      .map((q) => q.id)
      .filter((id) => !/^(swiss_property|business_|pension_capital|capital_)/.test(id))
      .filter((id) => !SOURCE_TAX.includes(id) && !/^(arrival|departure)_date$/.test(id));
    const shared = new Set(sharedQuestionnaire2026().questions.map((q) => q.id));
    expect(ids.filter((id) => !shared.has(id))).toEqual([
      'shared_children',
      'child_band',
      'child_care',
      'commune',
      'moved',
      'church',
      'old_age',
    ]);
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('commute').map((o) => o.value)).not.toContain('public_transport_long');
    expect(options('commute_transit_usable').map((o) => o.value)).toEqual(['yes', 'no']);
    // The premiums count up to a maximum (StG § 34 Abs. 1 Ziff. 9): their attestation is asked for.
    expect(file.requirements.map((r) => r.id)).toContain('health_premiums');
    expect(file.place).toEqual({ en: 'Thurgau', fr: 'Thurgovie', de: 'Thurgau', it: 'Turgovia' });
  });

  it('says everything in English, French, German and Italian, with an official page', () => {
    const file = tgQuestionnaire2026();
    const missing: string[] = [];
    const visit = (v: unknown, where: string): void => {
      if (Array.isArray(v)) return v.forEach((x, i) => visit(x, `${where}[${i}]`));
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.en === 'string' && typeof o.fr === 'string') {
          for (const l of ['de', 'it']) if (typeof o[l] !== 'string' || !o[l]) missing.push(where);
          return;
        }
        for (const [k, x] of Object.entries(o)) visit(x, `${where}.${k}`);
      }
    };
    visit(file, 'tg');
    expect(missing).toEqual([]);
    expect(JSON.stringify(file)).not.toMatch(/[—–ß]|undefined/);
    expect(JSON.stringify(file.questions.map((q) => [q.text, q.explain]))).not.toMatch(
      /CHF|Fr\.|franc/i,
    );
    for (const item of [...file.questions, ...file.requirements]) {
      expect(item.explain?.de, item.id).toBeTruthy();
      // Thurgau's own documents; the canton question keeps its federal page (shared).
      expect(FEDERAL.has(item.id) ? ALL_URLS : TG_URLS, item.id).toContain(
        item.learnMore!.url.replace(/#page=\d+$/, ''),
      );
    }
    for (const r of file.requirements) expect(r.source, r.id).toMatch(/^tg-na-(law|stp)-/);
    const de = JSON.stringify(file.questions.map((q) => [q.text, q.help, q.explain]));
    expect(de).not.toMatch(/\b(Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihnen|Sie haben|haben Sie)\b/);
    expect(file.notSupported.en).toMatch(/eFisc/);
    expect(file.notSupported.de).toMatch(/eFisc/);
  });

  it('asks a single employee in Frauenfeld 18 questions, then lists what is missing', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    const asked = walk(e, ledger, SINGLE_IN_FRAUENFELD);
    expect(asked).toEqual(Object.keys(SINGLE_IN_FRAUENFELD));
    expect(ledger.get('profile.commune')?.value).toBe('4566');
    const snap = e.snapshot(ledger);
    expect(e.next(snap)).toBeUndefined();
    expect(e.notSupported(snap)).toEqual([]);
    expect(e.requirements(snap, []).map((r) => r.id)).toEqual([
      'salary_certificate:p1',
      'pillar3a:p1',
      'health_premiums:p1',
      'banks',
    ]);
  });

  it('finds a commune by its name, accents and case aside, and refuses another canton’s', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'TG', civil_status: 'married', children: 0 });
    for (const [said, bfs] of [
      ['KREUZLINGEN', '4671'],
      ['weinfelden', '4946'],
      ['Bürglen', '4911'],
      ['münchwilen', '4746'],
    ] as const) {
      e.answer(ledger, 'commune', said, USER);
      expect(ledger.get('profile.commune')?.value, said).toBe(bfs);
    }
    expect(() => e.answer(ledger, 'commune', 'Winterthur', USER)).toThrow(QuestionnaireError);
  });

  it('asks whether a child is in training only at 16 and 17, and no childcare after 14', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'TG',
      civil_status: 'married',
      children: 3,
      children_custody: 'with_household',
      'child_age:child1': 20,
      'child_age:child2': 16,
      'child_age:child3': 15,
    });
    const of = (key: string, n: number) => e.snapshot(ledger).answers.get(`${key}|child${n}`);
    expect(of('tg.child_band', 1)).toBe('training_20');
    expect(of('tg.child_band', 3)).toBe('under16');
    // The deduction is higher in training from the 16th birthday (StG § 36 Abs. 2 Ziff. 1).
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_band'))).toEqual([
      'child_band:child2',
    ]);
    e.answer(ledger, 'child_band:child2', 'minor_training', USER);
    e.answer(ledger, 'child_age:child3', 14, USER);
    e.answer(ledger, 'childcare', 'creche_or_daycare', USER);
    // 14 during the year: what was paid before the birthday counts.
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_care'))).toEqual([
      'child_care:child3',
    ]);
    e.answer(ledger, 'child_care:child3', "3'000", USER);
    expect(ledger.get('tg.child_care', 'child3')?.value).toBe(300_000);
    e.answer(ledger, 'children_custody', 'elsewhere', USER);
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_'))).toEqual([]);
  });

  it('asks how parents share the children only in shared custody without child support', () => {
    const asks = (support: string) => {
      const e = engine();
      const ledger = new Ledger(2026, KEYS);
      walk(e, ledger, {
        canton: 'TG',
        civil_status: 'divorced',
        children: 1,
        children_custody: 'shared',
        child_support: support,
      });
      return slotIds(e, ledger).includes('shared_children');
    };
    expect(['none_i_earn_more', 'none_other_earns_more', 'none_unsure'].map(asks)).toEqual([
      true,
      true,
      true,
    ]);
    expect(['i_receive', 'i_pay'].map(asks)).toEqual([false, false]);
  });

  it('asks about the AHV age only with a pension or benefits, and never a widowed person', () => {
    const asks = (civil: string, sources: string[]) => {
      const e = engine();
      const ledger = new Ledger(2026, KEYS);
      walk(e, ledger, {
        canton: 'TG',
        civil_status: civil,
        children: 0,
        commune: 'Arbon',
        moved: 'no',
        'church:p1': 'none',
        'income_sources:p1': sources,
      });
      return slotIds(e, ledger).includes('old_age:p1');
    };
    expect(asks('single', ['salary'])).toBe(false);
    expect(asks('single', ['pension'])).toBe(true);
    expect(asks('divorced', ['replacement_income'])).toBe(true);
    // Widowed: the deduction comes in any case (StG § 36 Abs. 2 Ziff. 3).
    expect(asks('widowed', ['pension'])).toBe(false);
  });

  it('covers every move: inside Thurgau, from another canton, from abroad and to it', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'TG', civil_status: 'single', children: 0, commune: 'Arbon' });
    const refused = () => e.notSupported(e.snapshot(ledger)).map((n) => n.slotId);
    // The commune of 31 December taxes the whole year (StP 55 Nr. 2 ch. 1.1 to 1.3).
    for (const moved of ['within_tg', 'from_other_canton']) {
      e.answer(ledger, 'moved', moved, USER);
      expect(refused(), moved).toEqual([]);
    }
    // Part of a year (StG § 55 Abs. 3): the day is asked, the year's rate worked out.
    e.answer(ledger, 'moved', 'from_abroad', USER);
    expect(refused()).toEqual([]);
    expect(slotIds(e, ledger)).toContain('arrival_date:p1');
    e.answer(ledger, 'moved', 'leaving_switzerland', USER);
    expect(refused()).toEqual([]);
    expect(slotIds(e, ledger)).toContain('departure_date:p1');
    expect(() => e.answer(ledger, 'moved', 'within_sg', USER)).toThrow(QuestionnaireError);
  });
});

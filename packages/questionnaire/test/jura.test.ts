// The Jura questionnaire (data/ju/2026/questionnaire.yaml): in step with Jura's keys and communes
// (packages/rules-ju), every text in English, French, German and Italian, every page an official
// one, and the questions only Jura asks (each person's work rate, the household of a parent who
// isn't married, each child's age band and childcare, the commune and the move, each adult's church
// and the former commune) only where they apply. Synthetic answers only.
import { readFileSync } from 'node:fs';
import { Ledger } from '@taxpresso/ledger';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { communeOptions, juKeys, partOptions } from '@taxpresso/rules-ju';
import { describe, expect, it } from 'vitest';
import {
  juQuestionnaire2026,
  NBSP,
  QuestionnaireEngine,
  QuestionnaireError,
  sharedQuestionnaire2026,
} from '../src/index.js';

const KEYS = { ...KEYS_CANTON_2026, ...juKeys(2026) };
const engine = () => new QuestionnaireEngine(juQuestionnaire2026(), KEYS, communeOptions(2026));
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
const JU_URLS = urls('../../../docs/sources/ju/manifest.json');
const ALL_URLS = urls('../../../docs/sources/manifest.json');
/** Tax at source, asked in every canton (data/ch/2026/source-tax.yaml). */
const SOURCE_TAX = ['back_to_source', 'tou', 'lives_with_other_parent', 'parent_earns_more'];
/** A business's shared questions on the federal law (data/ch/2026/self-employment.yaml). */
const BUSINESS = ['business_year', 'business_place', 'business_special', 'business_losses_ifd'];
/** The questions every canton shares with a federal page. */
const FEDERAL = new Set(['canton', 'residence', ...SOURCE_TAX, ...BUSINESS]);
const GUIDE =
  'https://www.jura.ch/Htdocs/Files/v/81cc78891c5f1637d43c7c3fa46061ce931b57ab3a48c0e43a09d8c662c2395d.pdf';

/** A single employee in Delémont (synthetic). */
const SINGLE_IN_DELEMONT = {
  canton: 'JU',
  civil_status: 'single',
  children: 0,
  commune: 'Delémont',
  moved: 'no',
  'church:p1': 'none',
  'income_sources:p1': ['salary'],
  'employers:p1': 1,
  'work_rate:p1': 100,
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

describe('Jura questionnaire 2026', () => {
  it('matches Jura’s 2026 keys and communes exactly (the key-drift check)', () => {
    expect(engine().check()).toEqual([]);
    expect(communeOptions(2026)).toHaveLength(51);
    const file = juQuestionnaire2026();
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('church').map((o) => o.value)).toEqual(['catholic', 'reformed', 'none']);
    expect(options('child_age_band').map((o) => o.value)).toEqual([
      'under14',
      'minor',
      'young',
      'adult',
    ]);
    // The former communes are rules-ju's, each offered in its own commune, to a Catholic only.
    expect(options('commune_part').map((o) => o.value)).toEqual(
      partOptions(2026).map((o) => o.value),
    );
    for (const o of options('commune_part')) {
      expect(JSON.stringify(o.when), o.value).toContain(`"eq":"${o.value.split(':')[0]}"`);
    }
    const asked = JSON.stringify(file.questions.find((q) => q.id === 'commune_part')!.when);
    for (const o of partOptions(2026)) expect(asked).toContain(`"${o.bfs}"`);
    expect(asked).toContain('"in":["catholic"]');
  });

  it('takes the questions every canton shares, in the order of the return', () => {
    const file = juQuestionnaire2026();
    // The home its owners live in is ./home.test.ts's, a business ./business.test.ts's, a
    // lump sum ./lump-sums.test.ts's.
    const ids = file.questions
      .map((q) => q.id)
      .filter((id) => !/^(swiss_property|business_|pension_capital|capital_)/.test(id));
    expect(ids).toEqual([
      'canton',
      'civil_status',
      'children',
      'children_custody',
      'child_support',
      'own_household',
      'visiting_children',
      'child_age',
      'child_age_band',
      'childcare',
      'child_care',
      'commune',
      'moved',
      'arrival_date',
      'departure_date',
      'church',
      'commune_part',
      'income_sources',
      'employers',
      'work_rate',
      'residence',
      'taxed_at_source',
      ...SOURCE_TAX,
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
    expect(ids.filter((id) => !shared.has(id) && !SOURCE_TAX.includes(id))).toEqual([
      'own_household',
      'visiting_children',
      'child_age_band',
      'child_care',
      'commune',
      'moved',
      'church',
      'commune_part',
      'work_rate',
    ]);
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('commute').map((o) => o.value)).not.toContain('public_transport_long');
    expect(options('commute_transit_usable').map((o) => o.value)).toEqual(['yes', 'no']);
    // Jura deducts the premiums paid, up to a maximum: their attestation is asked for.
    expect(file.requirements.map((r) => r.id)).toContain('health_premiums');
    expect(file.place).toEqual({ en: 'Jura', fr: 'Jura', de: 'Jura', it: 'Giura' });
  });

  it('says everything in English, French, German and Italian, with an official page', () => {
    const file = juQuestionnaire2026();
    const missing: string[] = [];
    const visit = (v: unknown, where: string): void => {
      if (Array.isArray(v)) return v.forEach((x, i) => visit(x, `${where}[${i}]`));
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.en === 'string' && typeof o.fr === 'string') {
          for (const l of ['de', 'it']) {
            if (typeof o[l] !== 'string' || !o[l]) missing.push(`${where} ${l}`);
          }
          return;
        }
        for (const [k, x] of Object.entries(o)) visit(x, `${where}.${k}`);
      }
    };
    visit(file, 'ju');
    expect(missing).toEqual([]);
    const all = JSON.stringify(file);
    expect(all).not.toMatch(/—/);
    expect(JSON.stringify(file.questions.map((q) => [q.text, q.explain]))).not.toMatch(
      /CHF|Fr\.|franc/i,
    );
    for (const item of [...file.questions, ...file.requirements]) {
      expect(item.explain?.de, item.id).toBeTruthy();
      const { url, label } = item.learnMore!;
      // Jura's own documents; the shared federal questions keep their federal page.
      expect(FEDERAL.has(item.id) ? ALL_URLS : JU_URLS, item.id).toContain(
        url.replace(/#page=\d+$/, ''),
      );
      // A page of the guide is named by the page the link opens.
      if (url.startsWith(`${GUIDE}#page=`)) {
        const page = url.slice(`${GUIDE}#page=`.length);
        expect(label.en, item.id).toMatch(new RegExp(`^Jura tax guide 2025, p\\. ${page}: `));
        expect(label.fr, item.id).toMatch(new RegExp(`^Guide général 2025, p\\. ${page}${NBSP}: `));
        expect(label.de, item.id).toMatch(new RegExp(`^Wegleitung Jura 2025, S\\. ${page}: `));
        expect(label.it, item.id).toMatch(
          new RegExp(`^Guida fiscale del Giura 2025, p\\. ${page}: `),
        );
      }
    }
    for (const r of file.requirements) {
      expect(r.source, r.id).toMatch(/^ju-2025-guide-general p\. \d+(, p\. \d+)*$/);
    }
    const de = JSON.stringify(file.questions.map((q) => [q.text, q.help, q.explain]));
    expect(de).not.toMatch(/\b(Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihnen|Sie haben|haben Sie)\b/);
    for (const l of ['en', 'fr', 'de', 'it'] as const) {
      expect(file.notSupported[l]).toMatch(/JuraTax.*juratax\.ch/);
    }
  });

  it('asks a single employee in Delémont 19 questions, then lists what is missing', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    const asked = walk(e, ledger, SINGLE_IN_DELEMONT);
    expect(asked).toEqual(Object.keys(SINGLE_IN_DELEMONT));
    expect(ledger.get('profile.commune')?.value).toBe('6711');
    expect(ledger.get('ju.work_rate', 'p1')?.value).toBe(100);
    const snap = e.snapshot(ledger);
    expect(e.next(snap)).toBeUndefined();
    expect(e.notSupported(snap)).toEqual([]);
    expect(e.requirements(snap, []).map((r) => [r.id, r.source])).toEqual([
      ['salary_certificate:p1', 'ju-2025-guide-general p. 19'],
      ['pillar3a:p1', 'ju-2025-guide-general p. 30'],
      ['health_premiums:p1', 'ju-2025-guide-general p. 30'],
      ['banks', 'ju-2025-guide-general p. 23'],
    ]);
  });

  it('finds a commune by its name, accents and case aside, and refuses another canton’s', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'JU', civil_status: 'married', children: 0 });
    e.answer(ledger, 'commune', 'delemont', USER);
    expect(ledger.get('profile.commune')?.value).toBe('6711');
    // Moutier joined Jura on 1 January 2026.
    e.answer(ledger, 'commune', 'Moutier', USER);
    expect(ledger.get('profile.commune')?.value).toBe('6831');
    e.answer(ledger, 'commune', 'Delsberg', USER);
    expect(ledger.get('profile.commune')?.value).toBe('6711');
    expect(() => e.answer(ledger, 'commune', 'Lausanne', USER)).toThrow(QuestionnaireError);
  });

  it('asks a parent who isn’t married about their household, or the children’s visits', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'JU',
      civil_status: 'divorced',
      children: 1,
      children_custody: 'with_household',
    });
    expect(slotIds(e, ledger)).toContain('own_household');
    expect(slotIds(e, ledger)).not.toContain('visiting_children');
    e.answer(ledger, 'children_custody', 'elsewhere', USER);
    expect(slotIds(e, ledger)).not.toContain('own_household');
    expect(slotIds(e, ledger)).toContain('visiting_children');
    // Never married: the deduction for visits isn't theirs (ju-2025-guide-general p. 35).
    e.answer(ledger, 'civil_status', 'single', USER);
    expect(slotIds(e, ledger)).not.toContain('visiting_children');
    e.answer(ledger, 'children_custody', 'with_household', USER);
    e.answer(ledger, 'civil_status', 'married', USER);
    expect(slotIds(e, ledger)).not.toContain('own_household');
  });

  it('asks each child’s age, and the childcare per child only with several', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'JU',
      civil_status: 'married',
      children: 2,
      children_custody: 'with_household',
    });
    // The insurance maximum counts a child up to the year they turn 18, then a young adult.
    e.answer(ledger, 'child_age:child1', 18, USER);
    expect(e.snapshot(ledger).answers.get('ju.child_age|child1')).toBe('minor');
    e.answer(ledger, 'child_age:child1', 19, USER);
    expect(e.snapshot(ledger).answers.get('ju.child_age|child1')).toBe('young');
    e.answer(ledger, 'child_age:child2', 9, USER);
    expect(e.snapshot(ledger).answers.get('ju.child_age|child2')).toBe('under14');
    e.answer(ledger, 'childcare', 'creche_or_daycare', USER);
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_care:'))).toEqual([
      'child_care:child1',
      'child_care:child2',
    ]);
    e.answer(ledger, 'child_care:child2', "9'000", USER);
    expect(ledger.get('ju.child_care', 'child2')?.value).toBe(900_000);
    e.answer(ledger, 'child_age:child1', 26, USER);
    expect(e.notSupported(e.snapshot(ledger)).map((n) => n.what.en)).toContainEqual(
      expect.stringMatching(/A child over 25/),
    );
    e.answer(ledger, 'children', 1, USER);
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_care:'))).toEqual([]);
  });

  it('asks a Catholic of a merged commune which former commune, and nobody else', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'JU',
      civil_status: 'single',
      children: 0,
      commune: 'Val Terbi',
      moved: 'no',
      'church:p1': 'catholic',
    });
    const snap = e.snapshot(ledger);
    const slot = snap.slots.find((s) => s.id === 'commune_part')!;
    expect(e.render(slot, snap, 'en').options?.map((o) => o.value)).toEqual([
      '6730:Val Terbi',
      '6730:Corban',
      '6730:Montsevelier',
      '6730:Vermes',
    ]);
    e.answer(ledger, 'commune_part', '6730:Vermes', USER);
    expect(ledger.get('ju.commune_part')?.value).toBe('6730:Vermes');
    e.answer(ledger, 'church:p1', 'reformed', USER);
    expect(slotIds(e, ledger)).not.toContain('commune_part');
    e.answer(ledger, 'church:p1', 'catholic', USER);
    e.answer(ledger, 'commune', 'Porrentruy', USER);
    expect(slotIds(e, ledger)).not.toContain('commune_part');
  });

  it('says plainly what Jura doesn’t cover yet, and moves within Switzerland are fine', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'JU',
      civil_status: 'single',
      children: 0,
      commune: 'Alle',
      moved: 'within_ju',
      'church:p1': 'none',
      'income_sources:p1': ['salary', 'self_employment'],
      'employers:p1': 1,
      'residence:p1': 'permit_other',
    });
    e.answer(ledger, 'business_form:p1', 'partnership', USER);
    e.answer(ledger, 'special', ['inheritance_or_gift'], USER);
    expect(e.notSupported(e.snapshot(ledger)).map((n) => n.what.de)).toEqual([
      'Eine Erbschaft oder Schenkung',
      'Eine Personengesellschaft',
    ]);
    expect(e.notSupportedMessage('en')).toMatch(/JuraTax/);
    e.answer(ledger, 'moved', 'from_other_canton', USER);
    expect(e.notSupported(e.snapshot(ledger)).map((n) => n.slotId)).not.toContain('moved');
    e.answer(ledger, 'moved', 'from_abroad', USER);
    expect(slotIds(e, ledger)).toContain('arrival_date:p1');
    expect(() => e.answer(ledger, 'moved', 'within_fr', USER)).toThrow(QuestionnaireError);
  });
});

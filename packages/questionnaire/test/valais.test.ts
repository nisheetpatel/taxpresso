// The Valais questionnaire (data/vs/2026/questionnaire.yaml): in step with Valais's keys and communes
// (packages/rules-vs), every text in English, French, German and Italian, every page an official
// one, and the questions only Valais asks (who someone not married lives with, each child's age band
// and childcare, looking after their own children, the commune and the move, the church of five
// communes, the reference age of a pensioner) only where they apply. Synthetic answers only.
import { readFileSync } from 'node:fs';
import { Ledger } from '@taxpresso/ledger';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { churchCommunes, communeOptions, vsKeys } from '@taxpresso/rules-vs';
import { describe, expect, it } from 'vitest';
import {
  NBSP,
  QuestionnaireEngine,
  QuestionnaireError,
  sharedQuestionnaire2026,
  vsQuestionnaire2026,
} from '../src/index.js';

const KEYS = { ...KEYS_CANTON_2026, ...vsKeys(2026) };
const engine = () => new QuestionnaireEngine(vsQuestionnaire2026(), KEYS, communeOptions(2026));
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
const VS_URLS = urls('../../../docs/sources/vs/manifest.json');
const ALL_URLS = urls('../../../docs/sources/manifest.json');
/** Tax at source, asked in every canton (data/ch/2026/source-tax.yaml). */
const SOURCE_TAX = ['back_to_source', 'tou', 'lives_with_other_parent', 'parent_earns_more'];
/** A business's shared questions on the federal law (data/ch/2026/self-employment.yaml). */
const BUSINESS = ['business_year', 'business_place', 'business_special', 'business_losses_ifd'];
/** The questions every canton shares with a federal page. */
const FEDERAL = new Set(['canton', 'residence', ...SOURCE_TAX, ...BUSINESS]);
const GUIDE = 'https://www.vs.ch/documents/d/scc/guide-2025_f_final';

/** A single employee in Sierre (synthetic). */
const SINGLE_IN_SIERRE = {
  canton: 'VS',
  civil_status: 'single',
  living: 'alone',
  children: 0,
  commune: 'Sierre',
  moved: 'no',
  'income_sources:p1': ['salary'],
  'employers:p1': 1,
  'residence:p1': 'swiss',
  'commute:p1': 'public_transport',
  'commute_transit_cost:p1': 900,
  'meal_days:p1': 200,
  'pillar3a:p1': true,
  'lpp_buyin:p1': false,
  payments: [],
  banks: 1,
  crypto: false,
  special: [],
};

describe('Valais questionnaire 2026', () => {
  it('matches Valais’s 2026 keys and communes exactly (the key-drift check)', () => {
    expect(engine().check()).toEqual([]);
    expect(communeOptions(2026)).toHaveLength(122);
    const file = vsQuestionnaire2026();
    const question = (id: string) => file.questions.find((q) => q.id === id)!;
    const values = (id: string) => question(id).options!.map((o) => o.value);
    expect(values('living')).toEqual(['alone', 'partner', 'others']);
    expect(values('child_age_band')).toEqual(['under6', 'from6', 'from14', 'from16']);
    expect(values('church')).toEqual(['catholic', 'reformed', 'none']);
    // The church is asked in the communes with a church tax of their own, and only there.
    expect(question('church').when).toEqual({
      key: 'profile.commune',
      in: churchCommunes(2026).map(String),
    });
  });

  it('takes the questions every canton shares, in the order of the return', () => {
    const file = vsQuestionnaire2026();
    // The home its owners live in is ./home.test.ts's, a business ./business.test.ts's, a
    // lump sum ./lump-sums.test.ts's.
    const ids = file.questions
      .map((q) => q.id)
      .filter((id) => !/^(swiss_property|business_|pension_capital|capital_)/.test(id));
    expect(ids).toEqual([
      'canton',
      'civil_status',
      'living',
      'children',
      'children_custody',
      'child_support',
      'child_age',
      'child_age_band',
      'childcare',
      'child_care',
      'own_childcare',
      'commune',
      'moved',
      'arrival_date',
      'departure_date',
      'church',
      'income_sources',
      'avs_age',
      'employers',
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
      'pillar3a',
      'lpp_buyin',
      'payments',
      'banks',
      'crypto',
      'special',
    ]);
    const shared = new Set(sharedQuestionnaire2026().questions.map((q) => q.id));
    expect(ids.filter((id) => !shared.has(id) && !SOURCE_TAX.includes(id))).toEqual([
      'living',
      'child_age_band',
      'child_care',
      'own_childcare',
      'commune',
      'moved',
      'church',
      'avs_age',
    ]);
    expect(file.place).toEqual({ en: 'Valais', fr: 'Valais', de: 'Wallis', it: 'Vallese' });
  });

  it('says everything in English, French, German and Italian, with an official page', () => {
    const file = vsQuestionnaire2026();
    const missing: string[] = [];
    const visit = (v: unknown, where: string): void => {
      if (Array.isArray(v)) return v.forEach((x, i) => visit(x, `${where}[${i}]`));
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.en === 'string' && typeof o.fr === 'string') {
          for (const lang of ['de', 'it']) if (!o[lang]) missing.push(`${where}.${lang}`);
          return;
        }
        for (const [k, x] of Object.entries(o)) visit(x, `${where}.${k}`);
      }
    };
    visit(file, 'vs');
    expect(missing).toEqual([]);
    const all = JSON.stringify(file);
    expect(all).not.toMatch(/—|ß/);
    // Nothing is left of the canton it was modelled on.
    expect(
      JSON.stringify([file.questions.filter((q) => q.id !== 'canton'), file.requirements]),
    ).not.toMatch(/fribourg|freiburg|friburgo|FriTax|www\.fr\.ch/i);
    expect(JSON.stringify(file.questions.map((q) => [q.text, q.explain]))).not.toMatch(
      /CHF|Fr\.|franc/i,
    );
    for (const item of [...file.questions, ...file.requirements]) {
      expect(item.explain?.de, item.id).toBeTruthy();
      const { url, label } = item.learnMore!;
      // Valais's own documents; the canton question keeps its federal page (shared).
      expect(FEDERAL.has(item.id) ? ALL_URLS : VS_URLS, item.id).toContain(
        url.replace(/#page=\d+$/, ''),
      );
      // A page of the guide is named by the page the link opens.
      if (url.startsWith(`${GUIDE}#page=`)) {
        const page = url.slice(`${GUIDE}#page=`.length);
        expect(label.en, item.id).toMatch(new RegExp(`^Valais tax guide 2025, p\\. ${page}: `));
        expect(label.fr, item.id).toMatch(
          new RegExp(`^Guide de la déclaration 2025, p\\. ${page}${NBSP}: `),
        );
        expect(label.de, item.id).toMatch(new RegExp(`^Wegleitung Wallis 2025, S\\. ${page}: `));
      }
    }
    for (const r of file.requirements) {
      if (/^(business_|avs_)/.test(r.id)) continue;
      expect(r.source, r.id).toMatch(/^vs-2025-guide-declaration p\. \d+(, p\. \d+)*$/);
    }
    const de = JSON.stringify(file.questions.map((q) => [q.text, q.help, q.explain]));
    expect(de).not.toMatch(/\b(Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihnen|Sie haben|haben Sie)\b/);
    expect(file.notSupported.en).toMatch(/VSTax/);
    expect(file.notSupported.de).toMatch(/vstax\.ch/);
  });

  it('asks a single employee in Sierre 18 questions, then lists what is missing', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    const asked = walk(e, ledger, SINGLE_IN_SIERRE);
    expect(asked).toEqual(Object.keys(SINGLE_IN_SIERRE));
    expect(ledger.get('profile.commune')?.value).toBe('6248');
    const snap = e.snapshot(ledger);
    expect(e.next(snap)).toBeUndefined();
    expect(e.notSupported(snap)).toEqual([]);
    expect(e.chips(snap, 'en')).toEqual([
      'Valais',
      'Single',
      'Lives alone',
      'No children',
      'Sierre',
      '1 employer',
      'Pays into 3a',
      '1 bank',
    ]);
    expect(e.requirements(snap, []).map((r) => [r.id, r.source])).toEqual([
      ['salary_certificate:p1', 'vs-2025-guide-declaration p. 13'],
      ['pillar3a:p1', 'vs-2025-guide-declaration p. 32'],
      ['health_premiums:p1', 'vs-2025-guide-declaration p. 37'],
      ['banks', 'vs-2025-guide-declaration p. 20'],
    ]);
  });

  it('finds a commune by its name in either language, and refuses another canton’s', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'VS', civil_status: 'married', children: 0 });
    for (const [said, bfs] of [
      ['Sitten', '6266'],
      ['SIERRE', '6248'],
      ['Siders', '6248'],
      ['Brig', '6002'],
      ['Viège', '6297'],
      ['Val-d’Illiez', '6157'],
    ] as const) {
      e.answer(ledger, 'commune', said, USER);
      expect(ledger.get('profile.commune')?.value, said).toBe(bfs);
    }
    expect(() => e.answer(ledger, 'commune', 'Lausanne', USER)).toThrow(QuestionnaireError);
  });

  it('asks who someone not married lives with, and no one else', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'VS', civil_status: 'divorced' });
    expect(slotIds(e, ledger)).toContain('living');
    e.answer(ledger, 'civil_status', 'married', USER);
    expect(slotIds(e, ledger)).not.toContain('living');
  });

  it('asks each child’s age, and the childcare per child only with several', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'VS',
      civil_status: 'married',
      children: 3,
      children_custody: 'with_household',
    });
    const bands: [number, string][] = [
      [5, 'under6'],
      [6, 'from6'],
      [13, 'from6'],
      [14, 'from14'],
      [15, 'from14'],
      [16, 'from16'],
      [20, 'from16'],
    ];
    for (const [age, band] of bands) {
      e.answer(ledger, 'child_age:child1', age, USER);
      expect(e.snapshot(ledger).answers.get('vs.child_age|child1'), `${age}`).toBe(band);
    }
    e.answer(ledger, 'childcare', 'creche_or_daycare', USER);
    // Not for the first child, now 20: childcare counts until the 14th birthday.
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_care'))).toEqual([
      'child_care:child2',
      'child_care:child3',
    ]);
    e.answer(ledger, 'child_care:child2', "9'000", USER);
    expect(ledger.get('vs.child_care', 'child2')?.value).toBe(900_000);
    // One child: the invoices' total is that child's, not asked.
    e.answer(ledger, 'children', 1, USER);
    expect(slotIds(e, ledger).filter((id) => id.startsWith('child_care'))).toEqual([]);
    expect(slotIds(e, ledger)).toContain('own_childcare');
    // Children mostly with the other parent: nothing asked about them.
    e.answer(ledger, 'children_custody', 'elsewhere', USER);
    expect(slotIds(e, ledger).filter((id) => /^(child_|own_)/.test(id))).toEqual([]);
  });

  it('asks each adult’s church only in the five communes that levy a church tax', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'VS', civil_status: 'married', children: 0 });
    for (const name of ['Saxon', 'Vouvry', 'Savièse', 'Sion', 'Törbel']) {
      e.answer(ledger, 'commune', name, USER);
      expect(slotIds(e, ledger), name).toEqual(
        expect.arrayContaining(['church:p1', 'church:p2']) as string[],
      );
    }
    for (const name of ['Sierre', 'Martigny', 'Monthey', 'Brig', 'Visp', 'Zermatt']) {
      e.answer(ledger, 'commune', name, USER);
      expect(slotIds(e, ledger).join(), name).not.toContain('church');
    }
  });

  it('asks a pensioner whether they have reached the reference age', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { ...SINGLE_IN_SIERRE, 'income_sources:p1': ['pension'] });
    expect(slotIds(e, ledger)).toContain('avs_age:p1');
    e.answer(ledger, 'income_sources:p1', ['salary'], USER);
    expect(slotIds(e, ledger)).not.toContain('avs_age:p1');
  });

  it('says plainly what Valais doesn’t cover yet', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { ...SINGLE_IN_SIERRE, special: ['inheritance_or_gift', 'foreign_income'] });
    expect(e.notSupported(e.snapshot(ledger)).map((n) => n.what.de)).toEqual([
      'Eine Erbschaft oder Schenkung',
      'Einkünfte aus dem Ausland',
    ]);
    expect(e.notSupportedMessage('fr')).toMatch(/VSTax/);
    e.answer(ledger, 'special', [], USER);
    // The commune of 31 December taxes the whole year, after any move in Switzerland.
    for (const moved of ['within_vs', 'from_other_canton', 'from_abroad']) {
      e.answer(ledger, 'moved', moved, USER);
      expect(e.notSupported(e.snapshot(ledger)), moved).toEqual([]);
    }
    expect(slotIds(e, ledger)).toContain('arrival_date:p1');
    expect(() => e.answer(ledger, 'moved', 'within_fr', USER)).toThrow(QuestionnaireError);
  });
});

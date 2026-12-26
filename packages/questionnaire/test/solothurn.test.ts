// The Solothurn questionnaire (data/so/2026/questionnaire.yaml): in step with Solothurn's keys and
// communes (packages/rules-so), every text in English, French, German and Italian, every page an
// official one, and the questions only Solothurn asks (the year a spouse died, each child's age
// band, church and childcare, who bears the upkeep, the commune, the move and the church) only where
// they apply. Synthetic answers only.
import { readFileSync } from 'node:fs';
import { Ledger } from '@taxpresso/ledger';
import { KEYS_CANTON_2026 } from '@taxpresso/rules-ch';
import { communeOptions, soKeys } from '@taxpresso/rules-so';
import { describe, expect, it } from 'vitest';
import {
  QuestionnaireEngine,
  QuestionnaireError,
  sharedQuestionnaire2026,
  soQuestionnaire2026,
} from '../src/index.js';

const KEYS = { ...KEYS_CANTON_2026, ...soKeys(2026) };
const engine = () => new QuestionnaireEngine(soQuestionnaire2026(), KEYS, communeOptions(2026));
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
const SO_URLS = urls('../../../docs/sources/so/manifest.json');
const ALL_URLS = urls('../../../docs/sources/manifest.json');
/** Tax at source, asked in every canton (data/ch/2026/source-tax.yaml). */
const SOURCE_TAX = ['back_to_source', 'tou', 'lives_with_other_parent', 'parent_earns_more'];
/** A business's shared questions on the federal law (data/ch/2026/self-employment.yaml). */
const BUSINESS = ['business_year', 'business_place', 'business_special', 'business_losses_ifd'];
/** The questions every canton shares with a federal page. */
const FEDERAL = new Set(['canton', 'residence', ...SOURCE_TAX, ...BUSINESS]);

/** A single employee in Olten (synthetic). */
const SINGLE_IN_OLTEN = {
  canton: 'SO',
  civil_status: 'single',
  children: 0,
  commune: 'Olten',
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

describe('Solothurn questionnaire 2026', () => {
  it('matches Solothurn’s 2026 keys and communes exactly (the key-drift check)', () => {
    expect(engine().check()).toEqual([]);
    expect(communeOptions(2026)).toHaveLength(104);
    const file = soQuestionnaire2026();
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('child_age_band').map((o) => o.value)).toEqual([
      'under14',
      'under16',
      'under18',
      'adult',
    ]);
    for (const id of ['church', 'child_church']) {
      expect(options(id).map((o) => o.value)).toEqual([
        'reformed',
        'catholic',
        'christ_catholic',
        'none',
      ]);
    }
    expect(options('moved').map((o) => o.value)).toEqual([
      'no',
      'within_so',
      'from_other_canton',
      'from_abroad',
      'leaving_switzerland',
    ]);
    expect(options('moved').filter((o) => o.notSupported)).toEqual([]);
  });

  it('takes the questions every canton shares, in the order of the law', () => {
    const file = soQuestionnaire2026();
    const ids = file.questions
      .map((q) => q.id)
      .filter((id) => !/^(swiss_property|business_|pension_capital|capital_)/.test(id))
      .filter((id) => !SOURCE_TAX.includes(id) && !/^(arrival|departure)_date$/.test(id));
    expect(ids).toEqual([
      'canton',
      'civil_status',
      'widowed_recent',
      'children',
      'children_custody',
      'child_support',
      'child_age',
      'child_age_band',
      'main_upkeep',
      'childcare',
      'child_care',
      'commune',
      'moved',
      'church',
      'child_church',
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
      'widowed_recent',
      'child_age_band',
      'main_upkeep',
      'child_care',
      'commune',
      'moved',
      'church',
      'child_church',
    ]);
    const options = (id: string) => file.questions.find((q) => q.id === id)!.options!;
    expect(options('commute').map((o) => o.value)).not.toContain('public_transport_long');
    expect(options('commute_transit_usable').map((o) => o.value)).toEqual(['yes', 'no']);
    // The premiums are deducted up to a maximum (§ 41 Abs. 2): their attestation is asked for.
    expect(file.requirements.map((r) => r.id)).toContain('health_premiums');
    expect(file.place).toEqual({ en: 'Solothurn', fr: 'Soleure', de: 'Solothurn', it: 'Soletta' });
  });

  it('says everything in English, French, German and Italian, with an official page', () => {
    const file = soQuestionnaire2026();
    const missing: string[] = [];
    const visit = (v: unknown, where: string): void => {
      if (Array.isArray(v)) return v.forEach((x, i) => visit(x, `${where}[${i}]`));
      if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.en === 'string' && typeof o.fr === 'string') {
          for (const lang of ['de', 'it']) {
            if (typeof o[lang] !== 'string' || !o[lang]) missing.push(`${where}.${lang}`);
          }
          return;
        }
        for (const [k, x] of Object.entries(o)) visit(x, `${where}.${k}`);
      }
    };
    visit(file, 'so');
    expect(missing).toEqual([]);
    expect(JSON.stringify(file)).not.toMatch(/[—–ß]|undefined|Claude|ChatGPT/);
    expect(JSON.stringify(file.questions.map((q) => [q.text, q.explain]))).not.toMatch(
      /CHF|Fr\.|franc/i,
    );
    for (const item of [...file.questions, ...file.requirements]) {
      expect(item.explain?.de, item.id).toBeTruthy();
      const { url, label } = item.learnMore!;
      expect(FEDERAL.has(item.id) ? ALL_URLS : SO_URLS, item.id).toContain(
        url.replace(/#page=\d+$/, ''),
      );
      // A page of the law or of a regulation is named by the page the link opens.
      if (url.startsWith('https://bgs.so.ch/')) {
        const page = /#page=(\d+)$/.exec(url)![1]!;
        expect(label.en, item.id).toMatch(new RegExp(`, p\\. ${page}: `));
        expect(label.fr, item.id).toMatch(new RegExp(`, p\\. ${page}.: `));
        expect(label.de, item.id).toMatch(new RegExp(`, S\\. ${page}: `));
        expect(label.it, item.id).toMatch(new RegExp(`, p\\. ${page}: `));
      }
    }
    for (const r of file.requirements) expect(r.source, r.id).toMatch(/^so-(2026|na)-law-/);
    const de = JSON.stringify(file.questions.map((q) => [q.text, q.help, q.explain]));
    expect(de).not.toMatch(/\b(Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihnen|Sie haben|haben Sie)\b/);
    expect(file.notSupported.en).toMatch(/eTax Solothurn/);
  });

  it('asks a single employee in Olten 18 questions, then lists what is missing', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    const asked = walk(e, ledger, SINGLE_IN_OLTEN);
    expect(asked).toEqual(Object.keys(SINGLE_IN_OLTEN));
    expect(ledger.get('profile.commune')?.value).toBe('2581');
    const snap = e.snapshot(ledger);
    expect(e.next(snap)).toBeUndefined();
    expect(e.notSupported(snap)).toEqual([]);
    expect(e.requirements(snap, []).map((r) => [r.id, r.source])).toEqual([
      ['salary_certificate:p1', 'so-2026-law-steuergesetz § 141 (p. 61)'],
      ['pillar3a:p1', 'so-2026-law-steuergesetz § 41 Abs. 1 Bst. i (p. 21)'],
      ['health_premiums:p1', 'so-2026-law-steuergesetz § 41 Abs. 2 and 3 (p. 22)'],
      ['banks', 'so-2026-law-steuergesetz § 141 (p. 61)'],
    ]);
  });

  it('finds a commune by its name and refuses another canton’s', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'SO', civil_status: 'single', children: 0 });
    e.answer(ledger, 'commune', 'feldbrunnen-st. niklaus', USER);
    expect(ledger.get('profile.commune')?.value).toBe('2544');
    expect(() => e.answer(ledger, 'commune', 'Langenthal', USER)).toThrow(QuestionnaireError);
  });

  it('asks a widowed person when their spouse died, and no one else', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'SO', civil_status: 'widowed' });
    expect(slotIds(e, ledger)).toContain('widowed_recent');
    e.answer(ledger, 'widowed_recent', true, USER);
    expect(ledger.get('so.widowed_recent')?.value).toBe(true);
    const other = new Ledger(2026, KEYS);
    walk(e, other, { canton: 'SO', civil_status: 'divorced' });
    expect(slotIds(e, other)).not.toContain('widowed_recent');
  });

  it('works out the bands of the children’s ages, and asks a church only under 16', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, {
      canton: 'SO',
      civil_status: 'married',
      children: 4,
      children_custody: 'with_household',
      'child_age:child1': 19,
      'child_age:child2': 17,
      'child_age:child3': 15,
      'child_age:child4': 8,
      childcare: 'creche_or_daycare',
    });
    const snap = e.snapshot(ledger);
    const derived = (id: string) => snap.derived.find((s) => s.id === id)?.value;
    expect([1, 2, 3, 4].map((n) => derived(`child_age_band:child${n}`))).toEqual([
      'adult',
      'under18',
      'under16',
      'under14',
    ]);
    expect([1, 2].map((n) => derived(`child_church:child${n}`))).toEqual(['none', 'none']);
    const ids = slotIds(e, ledger);
    expect(ids.filter((id) => id.startsWith('child_church'))).toEqual([
      'child_church:child3',
      'child_church:child4',
    ]);
    // Childcare counts until the 14th birthday: the older ones have none.
    expect([1, 2, 3].map((n) => derived(`child_care:child${n}`))).toEqual([0, 0, 0]);
    expect(ids).toContain('child_care:child4');
    expect(ids).not.toContain('main_upkeep');
  });

  it('asks who bears the upkeep in shared custody, without child support or for a child of age', () => {
    const alone = (support: string, age: number) => {
      const e = engine();
      const ledger = new Ledger(2026, KEYS);
      walk(e, ledger, {
        canton: 'SO',
        civil_status: 'divorced',
        children: 2,
        children_custody: 'shared',
        child_support: support,
        'child_age:child1': age,
        'child_age:child2': 9,
      });
      return slotIds(e, ledger);
    };
    expect(alone('none_i_earn_more', 12)).toContain('main_upkeep');
    expect(alone('i_receive', 12)).not.toContain('main_upkeep');
    expect(alone('i_receive', 19)).toContain('main_upkeep');
    // Paying child support: the other parent counts the children, their church too.
    expect(alone('i_pay', 12).filter((id) => id.startsWith('child_church'))).toEqual([]);
    expect(alone('i_receive', 12).filter((id) => id.startsWith('child_church'))).toHaveLength(2);
  });

  it('takes the ordinary case while a question is open, and says so', () => {
    const e = engine();
    const ledger = new Ledger(2026, KEYS);
    walk(e, ledger, { canton: 'SO', civil_status: 'widowed' });
    e.answer(ledger, 'children', 1, USER);
    e.answer(ledger, 'children_custody', 'shared', USER);
    const taken = e.assumptions(ledger);
    const value = (key: string) => taken.values.find((v) => v.key === key)?.value;
    expect(value('profile.commune')).toBe('2601');
    expect(value('so.widowed_recent')).toBe(false);
    expect(value('so.main_upkeep')).toBe(false);
    expect(taken.say.map((s) => s.en).join(' ')).toMatch(/town of Solothurn/);
  });
});

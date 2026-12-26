// Every constant cites a document of the sources library that was downloaded and checked
// (SPEC.md section 13, item 8b): each manifest id in a citation has status "ok" in
// docs/sources/lock.json and is followed by where to look (page, article or the part of a page).
// The citations written into the rules (the form's lines, the laws' rules) too. The canton's own
// amounts and scales of 2026 cite documents of 2026; the 2025 guide and form are cited for what is
// not indexed, as the 2026 ones come out early in 2027.
import { readFileSync } from 'node:fs';
import { ANNUITY_PER_THOUSAND, ifdParamsFor } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  ESTIMATE_TEXT,
  FEDERAL_NOTE,
  FEDERAL_RUBRICS,
  ANNEX5,
  NOTE,
  NOTE_VALUABLES,
  RUBRICS,
  VS_CITED_DOCUMENTS,
  VS_LUMP_SUM,
  VS_LUMP_SUM_CUT,
  VS_LUMP_SUM_RATE,
  VS_OFFICIAL_DOCUMENTS,
  VS_RULES,
  VS_TERMS,
  vsKeys,
  vsParamsFor,
  WEALTH_RUBRICS,
  type Cited,
} from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

const ID = /\b(?:vs|ch)-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9]/g;
/** Where to look in the document, right after its id. */
const PLACE = /^ (p\. \d|pp\. \d|art\. \d|\()/;

function expectCited(source: string, what: string) {
  const ids = source.match(ID) ?? [];
  expect(ids.length, `${what}: "${source}"`).toBeGreaterThan(0);
  for (const id of ids) {
    expect(lock[id]?.status, `${what}: ${id}`).toBe('ok');
    const after = source.slice(source.indexOf(id) + id.length);
    expect(after, `${what}: ${id} without a page, article or part`).toMatch(PLACE);
  }
}

const P = vsParamsFor(2026);
const CONSTANTS: [string, Cited<unknown>][] = [
  ['income scale, canton', P.income.canton],
  ['income scale, communes', P.income.communes],
  ['wealth scale', P.wealth],
  ['communes', P.communes],
  ...(Object.entries(P.amounts) as [string, Cited<unknown>][]),
];
const RULES = VS_RULES.map((r, i): [string, Cited<unknown>] => [`rule ${i}`, r]);

describe('citations', () => {
  it('every constant and rule', () => {
    for (const [name, c] of [...CONSTANTS, ...RULES]) expectCited(c.source, name);
  });

  it('each indexed amount cites the canton’s own table of 2026', () => {
    // What the law indexes (LF art. 32 al. 4 and 178 al. 5) or the canton sets each year.
    const indexed = [
      'carPerKm',
      'meals',
      'sideJobFlat',
      'pillar3a',
      'insurance',
      'child',
      'childcare',
      'ownChildcare',
      'twoEarner',
      'workingPensioner',
      'party',
      'training',
      'modestIncome',
      'pensionerAlone',
      'taxCut',
      'childRebate',
      'wealthDeduction',
    ] as const;
    for (const key of indexed) {
      expect(P.amounts[key].source, key).toContain('vs-2026-deductions-forfaitaires p. 1');
    }
    expect(P.income.canton.source).toMatch(/vs-2026-/);
  });

  it('no constant is an estimate', () => {
    for (const [name, c] of CONSTANTS) expect('estimate' in c, name).toBe(false);
  });

  it('every line of the return and of annex 5, and the federal deduction it has no line for', () => {
    for (const [code, r] of Object.entries(RUBRICS)) expectCited(r.source, code);
    for (const [code, r] of Object.entries(WEALTH_RUBRICS)) expectCited(r.source, `wealth ${code}`);
    for (const [code, r] of Object.entries(ANNEX5)) expectCited(r.source, `annex 5 ${code}`);
    for (const [code, r] of Object.entries(FEDERAL_RUBRICS)) {
      expectCited(r.source, `federal ${code}`);
    }
  });

  it('every key Valais defines, and the page to ask for more time', () => {
    for (const [key, def] of Object.entries(vsKeys(2026))) {
      if (key.startsWith('vs.') || key === 'profile.commune' || key === 'profile.moved') {
        expectCited(def.source ?? '', `key ${key}`);
      }
    }
    expectCited(VS_TERMS.moreTimeSource, 'more time');
  });

  it('the pillar 3a limits are the federal ones', () => {
    expect(P.amounts.pillar3a.value).toEqual(ifdParamsFor(2026).pillar3a.value);
  });

  it('the texts shown to the user have no en or em dash (CLAUDE.md, user-facing copy)', () => {
    for (const [name, text] of Object.entries({
      ...NOTE,
      ...ESTIMATE_TEXT,
      ...FEDERAL_NOTE,
      NOTE_VALUABLES,
    })) {
      expect(`${text.en} ${text.fr} ${text.de ?? ''} ${text.it ?? ''}`, name).not.toMatch(/[–—]/);
    }
    // Every note the dashboard shows says it in Italian too, with typographic apostrophes.
    for (const [name, text] of Object.entries({ ...NOTE, ...ESTIMATE_TEXT, NOTE_VALUABLES })) {
      expect(text.it, name).toBeTruthy();
      expect(text.it, name).not.toMatch(/\p{L}'\p{L}/u);
      expect(text.de, name).toBeTruthy();
      expect(text.de, name).not.toContain('ß');
    }
    for (const [name, c] of [...CONSTANTS, ...RULES]) {
      expect(c.source, name).not.toMatch(/[–—]/);
    }
  });
});

describe('the official Valais documents linked', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../../../docs/sources/vs/manifest.json', import.meta.url), 'utf8'),
  ) as { id: string; title: string; url: string; format: string }[];

  it('are the manifest’s, title and link', () => {
    expect(Object.keys(VS_OFFICIAL_DOCUMENTS).sort()).toEqual(manifest.map((m) => m.id).sort());
    for (const [id, doc] of Object.entries(VS_OFFICIAL_DOCUMENTS)) {
      const m = manifest.find((x) => x.id === id)!;
      expect(doc, id).toEqual({ title: m.title, url: m.url, pdf: m.format === 'pdf' });
    }
  });

  it('and the circular of Ticino that prints the federal table of annuities', () => {
    const all = JSON.parse(
      readFileSync(new URL('../../../docs/sources/manifest.json', import.meta.url), 'utf8'),
    ) as { entries: { id: string; title: string; url: string; format: string }[] };
    const more = Object.entries(VS_CITED_DOCUMENTS).filter(
      ([id]) => !(id in VS_OFFICIAL_DOCUMENTS),
    );
    expect(more.map(([id]) => id)).toEqual(['ti-na-circolare-3-2009-prestazioni-capitale']);
    for (const [id, doc] of more) {
      const m = all.entries.find((x) => x.id === id)!;
      expect(doc, id).toEqual({ title: m.title, url: m.url, pdf: m.format === 'pdf' });
      expect(ANNUITY_PER_THOUSAND.source).toContain(id);
    }
    expect(VS_TERMS.documents).toBe(VS_CITED_DOCUMENTS);
    expectCited(VS_LUMP_SUM.source, 'lump sums');
    expectCited(VS_LUMP_SUM_CUT.source, 'the 2 % less');
    expectCited(VS_LUMP_SUM_RATE.source, 'the 2 and 4 %');
  });
});

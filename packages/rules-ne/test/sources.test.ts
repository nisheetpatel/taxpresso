// Every constant cites a document of the sources library that was downloaded and checked
// (SPEC.md section 13, item 8b): each manifest id in a citation has status "ok" in
// docs/sources/lock.json and is followed by where to look (page, article, sheet or the part of a
// document). The citations written into the rules (the return's lines, the laws' rules) too. A 2026
// constant cites 2026 documents, or documents valid for every year, or the LCdir and its regulation in
// the version in force, which the canton's law collection gives (docs/sources/ne/manifest.json).
import { readdirSync, readFileSync } from 'node:fs';
import { ifdParamsFor } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  ASSESS_RULES,
  COMPUTE_RULES,
  FEDERAL_CHAPTER,
  FEDERAL_NOTE,
  FEDERAL_RUBRICS,
  NE_OFFICIAL_DOCUMENTS,
  NE_TERMS,
  neKeys,
  neParamsFor,
  NOTE,
  NOTE_VALUABLES,
  RUBRICS,
  WEALTH_RUBRICS,
  type Cited,
} from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

const ID = /\b(?:ne|ch)-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9]/g;
/** Where to look in the document, right after its id. */
const PLACE = /^ (p\. \d|art\. \d|sheet \S|\()/;

function expectCited(source: string, what: string) {
  const ids = source.match(ID) ?? [];
  expect(ids.length, `${what}: "${source}"`).toBeGreaterThan(0);
  for (const id of ids) {
    expect(lock[id]?.status, `${what}: ${id}`).toBe('ok');
    const after = source.slice(source.indexOf(id) + id.length);
    expect(after, `${what}: ${id} without a page, article, sheet or part`).toMatch(PLACE);
  }
}

function constants(): [string, Cited<unknown>][] {
  const P = neParamsFor(2026);
  return [
    ['income scale', P.incomeScale],
    ['wealth scale', P.wealthScale],
    ['coefficient', P.coefficient],
    ['communes', P.communes],
    ...(Object.entries(P.amounts) as [string, Cited<unknown>][]),
  ];
}

describe('citations', () => {
  it('every constant', () => {
    const rules = [...ASSESS_RULES(), ...COMPUTE_RULES()];
    for (const [name, c] of constants()) expectCited(c.source, name);
    rules.forEach((c, i) => expectCited(c.source, `rule ${i}`));
  });

  it('what cites a 2025 document says why it holds in 2026 (docs/sources/ne/NOTES.md)', () => {
    // The scales are printed for 2024 to 2026 and the coefficients' decree of 2025 sets 2026's; the
    // 230 working days and how the rebate is computed are in the general guide only.
    const cites = constants()
      .filter(([, c]) => /\bne-2025-/.test(c.source))
      .map(([name]) => name);
    expect(cites).toEqual([
      'income scale',
      'wealth scale',
      'coefficient',
      'yearDays',
      'childRebate',
    ]);
  });

  it('every line of the return, and of the federal tax', () => {
    for (const [code, r] of Object.entries(RUBRICS)) expectCited(r.source, code);
    for (const [code, r] of Object.entries(WEALTH_RUBRICS)) expectCited(r.source, `wealth ${code}`);
    for (const [code, r] of Object.entries(FEDERAL_RUBRICS)) expectCited(r.source, `IFD ${code}`);
    expectCited(FEDERAL_CHAPTER, 'the federal chapter');
  });

  it('the pillar 3a limits are the federal ones', () => {
    expect(neParamsFor(2026).amounts.pillar3a.value).toEqual(ifdParamsFor(2026).pillar3a.value);
  });

  it('the texts shown to the user have no en or em dash (CLAUDE.md, user-facing copy)', () => {
    for (const [name, text] of Object.entries({ ...NOTE, ...FEDERAL_NOTE, NOTE_VALUABLES })) {
      expect(`${text.en} ${text.fr} ${text.de} ${text.it}`, name).not.toMatch(/[–—]/);
    }
  });
});

describe('the keys and the terms', () => {
  it('every key Neuchâtel defines, and the page to ask for more time', () => {
    for (const [key, def] of Object.entries(neKeys(2026))) {
      if (key.startsWith('ne.') || key === 'profile.commune' || key === 'profile.moved') {
        expectCited(def.source ?? '', `key ${key}`);
      }
    }
    expectCited(NE_TERMS.moreTimeSource, 'more time');
  });
});

describe('the official Neuchâtel documents linked', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../../../docs/sources/ne/manifest.json', import.meta.url), 'utf8'),
  ) as { id: string; title: string; url: string; format: string }[];

  it('are the manifest’s, title and link', () => {
    expect(Object.keys(NE_OFFICIAL_DOCUMENTS).sort()).toEqual(manifest.map((m) => m.id).sort());
    for (const [id, doc] of Object.entries(NE_OFFICIAL_DOCUMENTS)) {
      const m = manifest.find((x) => x.id === id)!;
      expect(doc, id).toEqual({ title: m.title, url: m.url, pdf: m.format === 'pdf' });
    }
  });

  it('cover every Neuchâtel document the rules cite', () => {
    const dir = new URL('../src/', import.meta.url);
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) =>
      f.endsWith('.ts'),
    );
    for (const f of files) {
      const text = readFileSync(new URL(f, dir), 'utf8');
      for (const id of text.match(/\bne-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9]\b/g) ?? []) {
        expect(Object.keys(NE_OFFICIAL_DOCUMENTS), `${f}: ${id}`).toContain(id);
      }
    }
  });
});

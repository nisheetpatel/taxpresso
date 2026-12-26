// Every constant cites a document of the sources library that was downloaded and checked
// (SPEC.md section 13, item 8b): each manifest id in a citation has status "ok" in
// docs/sources/lock.json and is followed by where to look (page, article, sheet or the part of a
// document). The citations written into the rules (the return's lines, the laws' rules) too. A 2026
// constant cites 2026 documents, documents valid for every year or, for what the 2026 decree and law
// don't print, the 2025 guide: the canton has not published the 2026 one (docs/sources/ju/NOTES.md).
import { readdirSync, readFileSync } from 'node:fs';
import { ifdParamsFor } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  ASSESS_RULES,
  COMPUTE_RULES,
  FEDERAL_CHAPTER,
  FEDERAL_NOTE,
  JU_LUMP_SUM,
  JU_OFFICIAL_DOCUMENTS,
  JU_TERMS,
  juKeys,
  juParamsFor,
  NOTE,
  NOTE_VALUABLES,
  RUBRICS,
  WEALTH_RUBRICS,
  type Cited,
} from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

const ID = /\b(?:ju|ch)-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9]/g;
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

const constants = (): [string, Cited<unknown>][] => {
  const P = juParamsFor(2026);
  return [
    ['family scale', P.incomeScale.family],
    ['single scale', P.incomeScale.single],
    ['wealth scale', P.wealthScale],
    ['State rate', P.stateRate],
    ['communes', P.communes],
    ...(Object.entries(P.amounts) as [string, Cited<unknown>][]),
  ];
};

describe('citations', () => {
  it('every constant and rule of 2026', () => {
    for (const [name, c] of constants()) expectCited(c.source, name);
    [...ASSESS_RULES(), ...COMPUTE_RULES()].forEach((c, i) => expectCited(c.source, `rule ${i}`));
    expectCited(JU_LUMP_SUM.source, 'the lump sums');
  });

  it('nothing of 2026 rests on a 2025 document but the guide and its form', () => {
    const allowed = new Set(['ju-2025-guide-general', 'ju-2025-form-di']);
    for (const [name, c] of constants()) {
      const ids = c.source.match(ID) ?? [];
      expect(
        ids.filter((id) => id.includes('-2025-') && !allowed.has(id)),
        name,
      ).toEqual([]);
    }
  });

  it('every line of the return, and of the federal tax', () => {
    for (const [code, r] of Object.entries(RUBRICS)) expectCited(r.source, code);
    for (const [code, r] of Object.entries(WEALTH_RUBRICS)) expectCited(r.source, `wealth ${code}`);
    expectCited(FEDERAL_CHAPTER, 'the federal chapter');
  });

  it('the pillar 3a limits are the federal ones', () => {
    expect(juParamsFor(2026).amounts.pillar3a.value).toEqual(ifdParamsFor(2026).pillar3a.value);
  });

  it('the texts shown to the user have no en or em dash (CLAUDE.md, user-facing copy)', () => {
    for (const [name, text] of Object.entries({ ...NOTE, ...FEDERAL_NOTE, NOTE_VALUABLES })) {
      expect(`${text.en} ${text.fr} ${'de' in text ? text.de : ''}`, name).not.toMatch(/[–—]/);
    }
  });
});

describe('the keys and the terms', () => {
  it('every key Jura defines, and the page to ask for more time', () => {
    for (const [key, def] of Object.entries(juKeys(2026))) {
      if (key.startsWith('ju.') || key === 'profile.commune' || key === 'profile.moved') {
        expectCited(def.source ?? '', `key ${key}`);
      }
    }
    expectCited(JU_TERMS.moreTimeSource, 'more time');
  });
});

describe('the official Jura documents linked', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../../../docs/sources/ju/manifest.json', import.meta.url), 'utf8'),
  ) as { id: string; title: string; url: string; format: string }[];

  it('are the manifest’s, title and link', () => {
    expect(Object.keys(JU_OFFICIAL_DOCUMENTS).sort()).toEqual(manifest.map((m) => m.id).sort());
    for (const [id, doc] of Object.entries(JU_OFFICIAL_DOCUMENTS)) {
      const m = manifest.find((x) => x.id === id)!;
      expect(doc, id).toEqual({ title: m.title, url: m.url, pdf: m.format === 'pdf' });
    }
  });

  it('cover every Jura document the rules cite', () => {
    const dir = new URL('../src/', import.meta.url);
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) =>
      f.endsWith('.ts'),
    );
    for (const f of files) {
      const text = readFileSync(new URL(f, dir), 'utf8');
      for (const id of text.match(/\bju-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9]\b/g) ?? []) {
        expect(Object.keys(JU_OFFICIAL_DOCUMENTS), `${f}: ${id}`).toContain(id);
      }
    }
  });
});

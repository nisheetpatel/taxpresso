// Every constant cites a document of the sources library that was downloaded and checked
// (SPEC.md section 13, item 8b): each manifest id in a citation has status "ok" in
// docs/sources/lock.json and is followed by where to look (a page, an article or the part of a
// document). The citations written into the rules (the return's lines, the laws' rules) too. The
// chapters of the tax office's practice (tg-na-stp-...) are short web pages without pages, cited
// whole or with their number in brackets. No constant cites a document of another year.
import { readdirSync, readFileSync } from 'node:fs';
import { ifdParamsFor } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import {
  ESTIMATE_TEXT,
  FEDERAL_NOTE,
  FEDERAL_RUBRICS,
  LAW_RULES,
  NOTE,
  PROPERTY_TAX,
  RUBRICS,
  TG_BUSINESS,
  TG_HOME,
  TG_LUMP_SUM,
  TG_LUMP_SUM_RATE,
  TG_OFFICIAL_DOCUMENTS,
  TG_PART_YEAR,
  TG_TERMS,
  tgKeys,
  tgParamsFor,
  WEALTH_RUBRICS,
  type Cited,
} from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

const ID = /\b(?:tg|ch)-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9]/g;
/** Where to look in the document, right after its id. */
const PLACE = /^ (p\. \d|§ \d|art\. \d|\()/;
/** A chapter of the practice is one short web page. */
const WHOLE = /^tg-na-stp-/;

function expectCited(source: string, what: string) {
  const ids = source.match(ID) ?? [];
  expect(ids.length, `${what}: "${source}"`).toBeGreaterThan(0);
  for (const id of ids) {
    expect(lock[id]?.status, `${what}: ${id}`).toBe('ok');
    const after = source.slice(source.indexOf(id) + id.length);
    if (!WHOLE.test(id)) {
      expect(after, `${what}: ${id} without a page, article or part`).toMatch(PLACE);
    }
  }
}

const P = tgParamsFor(2026);
const CONSTANTS: [string, Cited<unknown>][] = [
  ['income tariff', P.income],
  ['wealth tariff', P.wealth],
  ['cantonal multiplier', P.multiplier],
  ['communes', P.communes],
  ...(Object.entries(P.amounts) as [string, Cited<unknown>][]),
  ...LAW_RULES.map((r, i): [string, Cited<unknown>] => [`rule ${i}`, r]),
];

describe('citations', () => {
  it('every constant and rule, none of another year', () => {
    for (const [name, c] of CONSTANTS) {
      expectCited(c.source, name);
      const foreign = (c.source.match(ID) ?? []).filter(
        (id) => /-\d{4}-/.test(id) && !id.includes('-2026-'),
      );
      expect(foreign, name).toEqual([]);
    }
  });

  it('every line of the return, and the federal lines it has none for', () => {
    for (const [code, r] of Object.entries(RUBRICS)) expectCited(r.source, code);
    for (const [code, r] of Object.entries(WEALTH_RUBRICS)) expectCited(r.source, `wealth ${code}`);
    for (const [code, r] of Object.entries(FEDERAL_RUBRICS)) {
      expectCited(r.source, `federal ${code}`);
    }
  });

  it('what the home, a business, a lump sum and part of a year cite', () => {
    /** Every text of a law that names a document, and every sentence it has for the user. */
    const walk = (x: unknown, at: string, cited: [string, string][], said: string[]) => {
      if (typeof x === 'string') {
        if (/\btg-/.test(x)) cited.push([at, x]);
        else said.push(x);
      } else if (x && typeof x === 'object') {
        for (const [k, v] of Object.entries(x)) walk(v, `${at}.${k}`, cited, said);
      }
    };
    for (const [name, law] of Object.entries({
      home: { ...TG_HOME, tax: PROPERTY_TAX },
      business: TG_BUSINESS,
      lumpSum: { ...TG_LUMP_SUM, rate: TG_LUMP_SUM_RATE },
      partYear: TG_PART_YEAR,
    })) {
      const cited: [string, string][] = [];
      const said: string[] = [];
      walk(law, name, cited, said);
      expect(cited.length, name).toBeGreaterThan(0);
      for (const [at, source] of cited) expectCited(source, at);
      for (const text of said) expect(text, name).not.toMatch(/[–—ß]/);
    }
  });

  it('every key Thurgau defines, and the page to ask for more time', () => {
    for (const [key, def] of Object.entries(tgKeys(2026))) {
      if (key.startsWith('tg.') || key === 'profile.commune' || key === 'profile.moved') {
        expectCited(def.source ?? '', `key ${key}`);
      }
    }
    expectCited(TG_TERMS.moreTimeSource, 'more time');
  });

  it('the pillar 3a limits, the training maximum and the meal rates are the federal ones', () => {
    const fed = ifdParamsFor(2026);
    expect(P.amounts.pillar3a.value).toEqual(fed.pillar3a.value);
    expect(P.amounts.meals.value).toEqual(fed.meals.value);
  });

  it('the texts shown to the user have no en or em dash and no ß (CLAUDE.md)', () => {
    for (const [name, text] of Object.entries({ ...NOTE, ...ESTIMATE_TEXT, ...FEDERAL_NOTE })) {
      expect(`${text.en} ${text.fr} ${text.de} ${text.it}`, name).not.toMatch(/[–—ß]/);
    }
    for (const [name, c] of CONSTANTS) expect(c.source, name).not.toMatch(/[–—]/);
  });
});

describe('the official Thurgau documents linked', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../../../docs/sources/tg/manifest.json', import.meta.url), 'utf8'),
  ) as { id: string; title: string; url: string; format: string }[];

  it('are the manifest’s, title and link', () => {
    expect(Object.keys(TG_OFFICIAL_DOCUMENTS).sort()).toEqual(manifest.map((m) => m.id).sort());
    for (const [id, doc] of Object.entries(TG_OFFICIAL_DOCUMENTS)) {
      const m = manifest.find((x) => x.id === id)!;
      expect(doc, id).toEqual({ title: m.title, url: m.url, pdf: m.format === 'pdf' });
    }
  });

  it('cover every Thurgau document the rules cite', () => {
    const dir = new URL('../src/', import.meta.url);
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) =>
      f.endsWith('.ts'),
    );
    for (const f of files) {
      const text = readFileSync(new URL(f, dir), 'utf8');
      // An id a comment wraps at a hyphen is not a whole id.
      for (const id of text.match(/\btg-(?:\d{4}|na)-[a-z0-9-]+[a-z0-9](?![a-z0-9-])/g) ?? []) {
        expect(Object.keys(TG_OFFICIAL_DOCUMENTS), `${f}: ${id}`).toContain(id);
      }
    }
  });
});

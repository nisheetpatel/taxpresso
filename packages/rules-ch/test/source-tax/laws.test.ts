// Each canton's law on tax at source: every statement cites a document of docs/sources with its
// place in it, its titles and links are the manifest's, its page for asking is an official one of
// the canton, its texts exist in the four languages of the dashboard.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FEDERAL_SOURCE_TAX,
  KEYS_SOURCE_TAX_2026,
  SOURCE_TAX_DOCUMENTS,
  SOURCE_TAX_LAWS,
  sourceTaxLaw,
  type SourceTaxCanton,
  type SourceTaxLaw,
} from '../../src/index.js';

interface Entry {
  id: string;
  title: string;
  url: string;
  format: string;
}
const read = (file: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../../docs/sources/${file}`, import.meta.url), 'utf8'));
const manifest = new Map(
  (read('manifest.json') as { entries: Entry[] }).entries.map((e) => [e.id, e]),
);
const lock = read('lock.json') as Record<string, { status: string }>;
const LAWS = Object.entries(SOURCE_TAX_LAWS) as [SourceTaxCanton, SourceTaxLaw][];

/** Every citation in a law: the strings under `source` and `facts`. */
function citations(value: unknown, key = ''): string[] {
  if (typeof value === 'string') return key === 'source' || key === 'fact' ? [value] : [];
  if (Array.isArray(value)) return value.flatMap((v) => citations(v));
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) =>
    k === 'facts'
      ? Object.values(v as object).flatMap((x) => citations(x, 'fact'))
      : citations(v, k),
  );
}
const cited = (source: string) => source.split(';').map((part) => part.trim().split(' ')[0]!);
/** Each text of a law, with its languages. */
function texts(value: unknown): Record<string, unknown>[] {
  if (!value || typeof value !== 'object') return [];
  const v = value as Record<string, unknown>;
  if (typeof v.en === 'string') return [v];
  return Object.values(v).flatMap(texts);
}

describe.each(LAWS)('the law of %s', (code, law) => {
  it('is the canton’s, for the tax year', () => {
    expect(law.canton).toBe(code);
    expect(sourceTaxLaw(code, 2026)).toBe(law);
    expect(sourceTaxLaw(code, 2025)).toBeUndefined();
    expect(law.tariffFile).toBe(`${code.toLowerCase()}-2026-source-tariff-ascii`);
    // The federal amount holds in every canton (OIS art. 9 al. 1).
    expect(law.gross.value).toBe(12_000_000);
  });

  it('cites a document of the library for every statement, with its place in it', () => {
    const all = citations(law);
    expect(all.length).toBeGreaterThan(15);
    for (const source of all) {
      for (const part of source.split(';')) {
        const [id = '', ...where] = part.trim().split(' ');
        expect(lock[id]?.status, `${id} in "${source}"`).toBe('ok');
        // The canton's own document or a federal one.
        expect(['ch', code.toLowerCase()], id).toContain(id.slice(0, 2));
        // A web page or a one-page form has no page to name.
        if (manifest.get(id)!.format === 'pdf') expect(where.join(' '), source).toMatch(/^p\. \d+/);
      }
    }
    // Its own law or leaflet says from which income and wealth, and how to ask.
    for (const s of [law.otherIncome.source, law.wealth.source, law.request.source]) {
      expect(s).toMatch(new RegExp(`^${code.toLowerCase()}-`));
    }
  });

  it('points to an official page or form of the canton', () => {
    const urls = [...manifest.values()]
      .filter((e) => e.id.startsWith(`${code.toLowerCase()}-`))
      .map((e) => e.url);
    expect(urls).toContain(law.request.url);
  });

  it('says every text in four languages, without a dash or a name of ours', () => {
    const all = texts(law);
    expect(all.length).toBeGreaterThanOrEqual(3);
    for (const t of all) {
      expect(Object.keys(t).sort()).toEqual(['de', 'en', 'fr', 'it']);
      for (const s of Object.values(t)) {
        expect(s).toMatch(/\S/);
        expect(s).not.toMatch(/—|Claude|preview|beta/i);
      }
    }
  });
});

describe('the documents cited for tax at source', () => {
  it('have the manifest’s title and link', () => {
    for (const [id, doc] of Object.entries(SOURCE_TAX_DOCUMENTS)) {
      const m = manifest.get(id);
      expect(doc, id).toEqual({ title: m?.title, url: m?.url, pdf: m?.format === 'pdf' });
    }
  });

  it('are all in the list', () => {
    const keys = Object.values(KEYS_SOURCE_TAX_2026).flatMap((k) =>
      'source' in k ? [k.source] : [],
    );
    const all = [
      ...LAWS.flatMap(([, law]) => citations(law)),
      ...Object.values(FEDERAL_SOURCE_TAX),
      ...keys,
    ].flatMap(cited);
    expect([...new Set(all)].filter((id) => !(id in SOURCE_TAX_DOCUMENTS))).toEqual([]);
  });

  it('has one file per canton registered', () => {
    const files = readdirSync(new URL('../../src/source-tax/cantons/', import.meta.url))
      .filter((f) => f !== 'index.ts')
      .map((f) => f.replace('.ts', '').toUpperCase());
    expect(files.sort()).toEqual(LAWS.map(([c]) => c).sort());
  });
});

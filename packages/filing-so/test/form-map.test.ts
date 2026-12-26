// The Solothurn form map: the law's terms in the order of the law, without any number, one place for
// every line the engine computes, each cited, glossed in four languages and flagged provisional (the
// form, its guide and eTax Solothurn couldn't be had).
import { readFileSync } from 'node:fs';
import { UNLISTED } from '@taxpresso/rules-ch';
import { RUBRIC_ORDER, RUBRICS } from '@taxpresso/rules-so';
import { describe, expect, it } from 'vitest';
import { FORM_SO_2026, SO_PAGE_IDS, solothurnFormMap } from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;
const form = FORM_SO_2026;

function expectCited(source: string, what: string) {
  expect(source, what).toMatch(/^so-(2026|na)-/);
  for (const part of source.split(';')) {
    expect(lock[part.trim().split(' ')[0]!]?.status, `${what}: ${part}`).toBe('ok');
  }
}

describe('the Solothurn form map', () => {
  it('has the pages in the order of the law, each cited', () => {
    expect(form.pages.map((p) => p.id)).toEqual([...SO_PAGE_IDS]);
    for (const p of form.pages) {
      expect(p.title, p.id).toMatch(/2026/);
      expectCited(p.source, p.id);
    }
  });

  it('gives every line of the engine one place, with its term, its gloss and its source', () => {
    for (const code of RUBRIC_ORDER) {
      const at = form.rubrics.filter((r) => r.key === code);
      expect(at, code).toHaveLength(1);
      expect(at[0]!.label).toBe(RUBRICS[code].term);
      expect(at[0]!.columns).toHaveLength(1);
    }
    const seen = new Set<string>();
    for (const r of form.rubrics) {
      expect(seen.has(r.key), r.key).toBe(false);
      seen.add(r.key);
      for (const lang of ['en', 'fr', 'de', 'it'] as const) {
        expect(r.gloss[lang], `${r.key} ${lang}`).toBeTruthy();
      }
      expect(`${r.label} ${Object.values(r.gloss).join(' ')}`, r.key).not.toMatch(/[–—ß]/);
      const page = form.pages.find((p) => p.id === r.page)!;
      expect(
        page.sections.map((s) => s.id),
        r.key,
      ).toContain(r.section);
      expectCited(r.source, r.key);
    }
    // Every gloss has its German and its Italian (packages/rules-ch, words/label-list.ts).
    expect([...UNLISTED]).toEqual([]);
  });

  it('never gives a line number, and says why', () => {
    expect(form.rubrics.filter((r) => r.code !== undefined)).toEqual([]);
    expect(form.provisional).toBe(true);
    expect(form.note?.en).toMatch(/doesn’t have Solothurn’s form/);
    expect(form.note?.en).toMatch(/without line numbers/);
    expect(form.note?.de).toMatch(/ohne Ziffern/);
    expect(solothurnFormMap(2026)).toBe(form);
    expect(() => solothurnFormMap(2025)).toThrow(/No Solothurn form map/);
  });
});

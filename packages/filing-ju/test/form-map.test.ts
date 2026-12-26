// The Jura form map: the codes of the 2025 return page by page, in the form's order, each line
// labelled as printed, glossed in four languages and cited; the spouse's lines with their C code;
// flagged provisional for 2026 (the 2026 return is not published).
import { readFileSync } from 'node:fs';
import { UNLISTED } from '@taxpresso/rules-ch';
import { DETAIL_RUBRICS, RUBRICS, WEALTH_RUBRICS } from '@taxpresso/rules-ju';
import { describe, expect, it } from 'vitest';
import { FORM_JU_2026, JU_PAGE_IDS, juraFormMap } from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;
const form = FORM_JU_2026;

describe('the Jura form map', () => {
  it('has the return’s pages 2, 3 and 4', () => {
    expect(form.pages.map((p) => p.id)).toEqual([...JU_PAGE_IDS]);
    expect(form.pages.map((p) => p.pdfPage)).toEqual([2, 3, 4]);
    expect(form.pages.every((p) => p.supported)).toBe(true);
    for (const p of form.pages) expect(p.title).toMatch(/2026/);
  });

  it('has every line labelled, glossed, placed and cited, no em dash', () => {
    const seen = new Set<string>();
    for (const r of form.rubrics) {
      const where = `${r.page} ${r.code}`;
      expect(r.code, where).toMatch(/^\d{3,4}C?$/);
      expect(`${r.label} ${r.gloss.en} ${r.gloss.fr}`, where).not.toMatch(/[–—_]/);
      const page = form.pages.find((p) => p.id === r.page)!;
      expect(
        page.sections.map((s) => s.id),
        where,
      ).toContain(r.section);
      expect(r.source, where).toMatch(/^ju-2025-form-di p\. [234]/);
      for (const id of r.source.match(/ju-\d{4}-[a-z-]+[a-z]/g) ?? [])
        expect(lock[id]?.status, `${where}: ${id}`).toBe('ok');
      expect(seen.has(r.code!), `${where} twice`).toBe(false);
      seen.add(r.code!);
    }
    expect([...UNLISTED]).toEqual([]);
  });

  it('gives the spouse’s line the same key and its own code', () => {
    const at = (key: string) => form.rubrics.filter((r) => r.key === key);
    expect(at('100').map((r) => [r.person, r.code])).toEqual([
      ['A', '100'],
      ['B', '100C'],
    ]);
    expect(at('500').map((r) => [r.person, r.code])).toEqual([
      ['A', '500'],
      ['B', '500C'],
    ]);
    // Dashes in the spouse's column: one line for the household.
    expect(at('340').map((r) => [r.person, r.code])).toEqual([['household', '340']]);
    expect(at('905').map((r) => [r.person, r.code])).toEqual([
      ['A', '905'],
      ['B', '905C'],
    ]);
  });

  it('has a place for every line the Jura engine computes', () => {
    const codes = new Set(form.rubrics.filter((r) => r.supported).map((r) => r.key));
    for (const code of [RUBRICS, DETAIL_RUBRICS, WEALTH_RUBRICS].flatMap((x) => Object.keys(x)))
      expect(codes, code).toContain(code);
    for (const total of ['480', '490', '560', '590', '690', '790', '840', '890'])
      expect(codes, total).toContain(total);
  });

  it('flags 2026 as provisional: the codes are the 2025 return’s', () => {
    expect(form).toMatchObject({ taxYear: 2026, formYear: 2025, provisional: true });
    for (const lang of ['en', 'fr', 'de', 'it'] as const) expect(form.note?.[lang]).toMatch(/2026/);
    expect(juraFormMap(2026)).toBe(form);
    expect(() => juraFormMap(2025)).toThrow(/No Jura form map/);
  });
});

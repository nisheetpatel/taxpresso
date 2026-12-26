// The Valais form map: the order you fill it in (annexes 1 to 5, then the return's pages 2 to 4), the
// codes as printed, one place per line and person on each page, every line labelled in French, glossed
// in four languages, and cited; and every line rules-vs computes has its place, but the two the tax
// office works out itself.
import { readFileSync } from 'node:fs';
import { ANNEX5, OFFICE, RUBRICS, WEALTH_RUBRICS } from '@taxpresso/rules-vs';
import { describe, expect, it } from 'vitest';
import { FORM_VS_2026, valaisFormMap, VS_PAGE_IDS } from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

describe('the Valais form map', () => {
  const form = FORM_VS_2026;

  it('has the pages in the order you fill them in, each cited from the 2025 return', () => {
    expect(form.pages.map((p) => p.id)).toEqual([...VS_PAGE_IDS]);
    expect(lock['vs-2025-form-personnes-physiques']?.status).toBe('ok');
    for (const p of form.pages) {
      expect(p.source, p.id).toBe(`vs-2025-form-personnes-physiques p. ${p.pdfPage}`);
      // Each page id fits get_form_values' section (at most 4 characters).
      expect(p.id.length, p.id).toBeLessThanOrEqual(4);
    }
    expect(form.pages.find((p) => p.id === 'A5-1')).toMatchObject({ person: 'A', pdfPage: 11 });
    expect(form.pages.find((p) => p.id === 'A5-2')).toMatchObject({ person: 'B', pdfPage: 11 });
  });

  it('labels, glosses, places and cites every line, once per person', () => {
    const seen = new Set<string>();
    for (const r of form.rubrics) {
      const where = `${r.page} ${r.key} ${r.person}`;
      expect(r.label, where).toBeTruthy();
      expect(r.gloss.en && r.gloss.fr && r.gloss.de && r.gloss.it, where).toBeTruthy();
      expect(`${r.label} ${JSON.stringify(r.gloss)}`, where).not.toMatch(/[–—ß]/);
      expect(r.label, where).not.toMatch(/\p{L}'\p{L}/u);
      const page = form.pages.find((p) => p.id === r.page)!;
      expect(
        page.sections.map((s) => s.id),
        where,
      ).toContain(r.section);
      expect(r.source, where).toMatch(/^vs-2025-form-personnes-physiques p\. \d+( \(code .+\))?$/);
      const k = `${r.page}|${r.key}|${r.person}`;
      expect(seen.has(k), `${where} twice`).toBe(false);
      seen.add(k);
    }
  });

  it('2026 uses the 2025 return, flagged provisional with a note in every language', () => {
    expect(form).toMatchObject({ taxYear: 2026, formYear: 2025, provisional: true });
    expect(form.note?.de).toMatch(/VSTax 2026/);
    expect(() => valaisFormMap(2025)).toThrow();
  });

  it('has a supported place for every line rules-vs computes, for the person who can have it', () => {
    const supported = new Set(
      form.rubrics.filter((r) => r.supported).map((r) => `${r.key}|${r.person}`),
    );
    const personOf = (code: string) =>
      /^(1910|2210)/.test(code)
        ? 'A'
        : /^(1920|2220)/.test(code)
          ? 'B'
          : /^[1-7]\d\d$/.test(code)
            ? 'A'
            : /^[1-7]\d\da$/.test(code)
              ? 'B'
              : 'household';
    for (const code of [...Object.keys(RUBRICS), ...Object.keys(ANNEX5)]) {
      if (OFFICE.has(code)) continue;
      expect(supported.has(`${code}|${personOf(code)}`), code).toBe(true);
    }
    for (const code of Object.keys(WEALTH_RUBRICS)) {
      expect(supported.has(`${code}|household`), code).toBe(true);
    }
    // The two the tax office works out itself have no line on the return.
    for (const code of OFFICE) expect(form.rubrics.some((r) => r.key === code)).toBe(false);
  });
});

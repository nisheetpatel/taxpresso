// The Neuchâtel form map: the annexes that carry to page 2 first, the lines of page 2 in the form's
// order with the codes the guide prints beside them, every line labelled in French as printed,
// glossed in four languages and cited; flagged provisional (the return itself is not in the library).
import { readFileSync } from 'node:fs';
import { RUBRICS, WEALTH_RUBRICS, lineNumber } from '@taxpresso/rules-ne';
import { describe, expect, it } from 'vitest';
import { FORM_NE_2026, NE_PAGE_IDS, neuchatelFormMap } from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;
const GUIDE = 'ne-2025-guide-instructions-generales-pp';

describe('the Neuchâtel form map', () => {
  const form = FORM_NE_2026;
  const at = (key: string) => form.rubrics.find((r) => r.key === key)!;

  it('puts the annexes that carry to page 2 first, then page 2 and the last page', () => {
    expect(form.pages.map((p) => p.id)).toEqual([...NE_PAGE_IDS]);
    expect(form.pages.filter((p) => !p.supported).map((p) => p.id)).toEqual([
      'A3',
      'A4',
      'A6',
      'A9',
    ]);
    for (const p of form.pages) {
      expect(p.title, p.id).toMatch(/2026$/);
      expect(p.source, p.id).toMatch(new RegExp(`^${GUIDE} p\\. \\d`));
    }
    expect(lock[GUIDE]?.status).toBe('ok');
  });

  it('labels, glosses, places and cites every line once', () => {
    const seen = new Set<string>();
    for (const r of form.rubrics) {
      const where = `${r.page} ${r.key}`;
      expect(r.label && r.gloss.en && r.gloss.fr, where).toBeTruthy();
      expect(`${r.label} ${r.gloss.en} ${r.gloss.fr}`, where).not.toMatch(/[–—]/);
      const page = form.pages.find((p) => p.id === r.page)!;
      expect(
        page.sections.map((s) => s.id),
        where,
      ).toContain(r.section);
      expect(r.source, where).toMatch(new RegExp(`^${GUIDE} p\\. \\d`));
      expect(seen.has(r.key), `${where} twice`).toBe(false);
      seen.add(r.key);
    }
  });

  it('gives the lines of page 2 in order, with the codes printed beside them (guide p. 16)', () => {
    const page2 = form.rubrics.filter((r) => r.page === 'P2');
    const number = (key: string) => {
      const [a, b = '0'] = key.split('.');
      // 1.11 reads "1, then 1, then 1"; 6.10 is the tenth line of chiffre 6.
      return Number(a) * 1000 + (Number(a) === 1 ? Number(b) : Number(b) * 10);
    };
    const keys = page2.map((r) => number(r.key));
    expect(keys).toEqual([...keys].sort((x, y) => x - y));
    // The codes of the last column, which grow with the lines too.
    const codes = page2.flatMap((r) => /\(code (\d+)\)/.exec(r.source)?.[1] ?? []).map(Number);
    expect(codes).toEqual([...codes].sort((x, y) => x - y));
    expect(codes).toContain(120);
    expect(codes).toContain(1220);
  });

  it('has a place for every line the Neuchâtel engine computes, in its column', () => {
    for (const code of Object.keys(RUBRICS)) {
      const r = at(lineNumber(code));
      expect(r?.supported, code).toBe(true);
      expect(r.columns, code).toContain('icc');
    }
    for (const code of Object.keys(WEALTH_RUBRICS)) {
      const r = at(code);
      expect(r?.supported, code).toBe(true);
      expect(r.columns, code).toContain('wealth');
    }
  });

  it('has a column for each person down to 2.6, one amount after that', () => {
    expect(at('1.11').parts).toEqual(['A', 'B']);
    expect(at('2.6').parts).toEqual(['A', 'B']);
    expect(at('2.7').parts).toBeUndefined();
    expect(at('6.1').parts).toBeUndefined();
    expect(at('A2-3A').parts).toEqual(['A', 'B']);
    expect(at('11')).toMatchObject({ columns: ['icc', 'wealth'], role: 'total' });
    for (const out of ['1.23', '1.32', '3.3', '4.2', '6.3', '6.7', '6.11', '7.3', '9', '10'])
      expect(at(out).supported, out).toBe(false);
  });

  it('flags the year as provisional: the 2025 guide’s lines, not the printed return', () => {
    expect(form).toMatchObject({ taxYear: 2026, formYear: 2025, provisional: true });
    expect(form.note?.en).toMatch(/doesn’t have the return itself/);
    expect(neuchatelFormMap(2026)).toBe(form);
    expect(() => neuchatelFormMap(2025)).toThrow(/No Neuchâtel form map/);
  });
});

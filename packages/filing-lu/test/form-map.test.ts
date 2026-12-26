// The Lucerne form map: the order the guide advises to fill it in, one place per code and person on
// each page, every line labelled in German as printed, glossed in English and French, and cited.
import { readFileSync } from 'node:fs';
import { FEDERAL_RUBRICS, RUBRICS, WEALTH_RUBRICS } from '@taxpresso/rules-lu';
import { describe, expect, it } from 'vitest';
import { FORM_LU_2025, FORM_LU_2026, LU_PAGE_IDS, lucerneFormMap } from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

/**
 * Every source starts where the line is printed: the year's guide's sample, or the Ergänzungsblatt
 * (the 2025 one for both years); every manifest id in it ("id p. 2; other-id p. 10") is an ok entry
 * of the library, and a guide cited is the year's.
 */
function expectCited(source: string, what: string, year: number) {
  expect(source, what).toMatch(
    new RegExp(
      `^(lu-${year}-guide-wegleitung p\\. 1[3-9] \\(Beispiel|lu-2025-form-ergaenzungsblatt-dbst p\\. 1 \\()`,
    ),
  );
  for (const part of source.split(';')) {
    const id = part.trim().split(' ')[0]!;
    expect(lock[id]?.status, `${what}: ${id}`).toBe('ok');
    if (id.includes('-guide-')) expect(id, what).toBe(`lu-${year}-guide-wegleitung`);
  }
}

describe('the Lucerne form map', () => {
  for (const form of [FORM_LU_2025, FORM_LU_2026]) {
    it(`${form.taxYear}: pages in the order the guide advises, each cited from the year’s forms`, () => {
      expect(form.pages.map((p) => p.id)).toEqual([...LU_PAGE_IDS]);
      for (const p of form.pages) {
        expect(p.title, p.id).toMatch(new RegExp(String(form.taxYear)));
        expect(p.gloss.en && p.gloss.fr, p.id).toBeTruthy();
        expectCited(p.source, p.id, form.taxYear);
      }
    });

    it(`${form.taxYear}: every line labelled, glossed, placed and cited, no em dash`, () => {
      const seen = new Set<string>();
      for (const r of form.rubrics) {
        const where = `${r.page} ${r.key}`;
        // Two lines the forms print without a Ziffer: the valuation year and page 1's lump sums.
        if (!['L-schatzungsjahr', 'S1-kapital'].includes(r.key)) {
          expect(r.code, where).toMatch(
            r.page === 'L' ? /^(A1|A10|A|B1|B2|C)$/ : /^(\d{3}t?|\d{1,2})$/,
          );
        }
        expect(r.label, where).toBeTruthy();
        expect(r.gloss.en && r.gloss.fr, where).toBeTruthy();
        expect(`${r.label} ${r.gloss.en} ${r.gloss.fr}`, where).not.toMatch(/[–—]/);
        const page = form.pages.find((p) => p.id === r.page)!;
        expect(
          page.sections.map((s) => s.id),
          where,
        ).toContain(r.section);
        expectCited(r.source, where, form.taxYear);
        const k = `${r.page}|${r.key}|${r.person}`;
        expect(seen.has(k), `${where} twice`).toBe(false);
        seen.add(k);
      }
    });
  }

  it('has a place for every line the Lucerne engine computes, and every line of the Ergänzungsblatt', () => {
    for (const form of [FORM_LU_2025, FORM_LU_2026]) {
      const codes = new Set(form.rubrics.filter((r) => r.supported).map((r) => r.key));
      for (const code of [
        ...Object.keys(RUBRICS),
        ...Object.keys(WEALTH_RUBRICS),
        // EV, the earlier business losses where the two taxes differ, is on no form.
        ...Object.keys(FEDERAL_RUBRICS).filter((k) => k !== 'EV'),
      ]) {
        expect(codes, `${form.taxYear} ${code}`).toContain(code);
      }
    }
  });

  it('puts each line in the column the form prints, and the Ergänzungsblatt in the federal one', () => {
    const at = (key: string) => FORM_LU_2026.rubrics.filter((r) => r.key === key);
    expect(at('100')[0]!.columns).toEqual(['icc']);
    expect(at('101')[0]!.person).toBe('B');
    expect(at('208t')[0]!.role).toBe('computed');
    expect(at('209t')[0]!.person).toBe('B');
    // Form B's total and page 3's line: the same Ziffer printed on both.
    expect(at('238').map((r) => `${r.page} ${r.role}`)).toEqual(['B total', 'S3 report']);
    expect(at('400')[0]!.columns).toEqual(['wealth']);
    expect(at('E13')[0]!.columns).toEqual(['ifd']);
    expect(at('E13')[0]!.code).toBe('13');
    expect(at('E23')[0]!.role).toBe('total');
    expect(at('E4')[0]!.supported).toBe(false);
    // The home its owners live in: form L, carried to 190 and 420.
    expect([at('190')[0]!.role, at('420')[0]!.role]).toEqual(['report', 'report']);
    expect(at('420')[0]!.supported).toBe(true);
    expect(at('L-A10')[0]!).toMatchObject({ page: 'L', code: 'A10', nature: 'deduction' });
    expect(at('118')[0]!.supported).toBe(false);
    for (const code of ['110', '115', '145', '290', '431']) {
      expect(at(code)[0]!.supported, code).toBe(true);
    }
    expect(at('434')[0]!.supported).toBe(false);
  });

  it('flags 2026 as provisional: the 2026 forms from the guide’s example, the 2025 Ergänzungsblatt', () => {
    expect(FORM_LU_2025.provisional).toBe(false);
    expect(FORM_LU_2026).toMatchObject({ taxYear: 2026, formYear: 2026, provisional: true });
    expect(FORM_LU_2026.note?.en).toMatch(/2026 Lucerne forms as the 2026 guide prints them/);
    expect(FORM_LU_2026.note?.en).toMatch(/2025 Ergänzungsblatt/);
    expect(`${FORM_LU_2026.note?.en} ${FORM_LU_2026.note?.fr}`).not.toMatch(/[–—]/);
    expect(lucerneFormMap(2026)).toBe(FORM_LU_2026);
    expect(() => lucerneFormMap(2027)).toThrow(/No Lucerne form map/);
  });

  it('2026: the lines the 2026 form changed (lu-2026-guide-wegleitung p. 15 and 17)', () => {
    const label = (form: typeof FORM_LU_2026, key: string) =>
      form.rubrics.find((r) => r.key === key)!;
    // Life annuities: the annuity received, no longer a percentage.
    expect(label(FORM_LU_2025, '134').label).toBe('Leibrenten, Person 1');
    expect(label(FORM_LU_2026, '134').label).toBe('Leibrenten, erhaltene Rente, Person 1');
    expect(label(FORM_LU_2026, '135').supported).toBe(false);
    // Pillar 3a: a box "davon Einkauf" for a catch-up payment, which Taxpresso does not prepare.
    expect(label(FORM_LU_2025, '260').gloss.en).toBe('Pillar 3a, person 1');
    expect(label(FORM_LU_2026, '260').gloss.en).toMatch(/davon Einkauf .* catch-up payment/);
    expect(label(FORM_LU_2026, '261').gloss.fr).toMatch(/davon Einkauf/);
  });
});

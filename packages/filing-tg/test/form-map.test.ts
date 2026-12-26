// The Thurgau form map: the lines of the income, the deductions, the wealth and the lump sums in the
// law's order, with the German terms of the law and the tax office's practice, glossed in four
// languages and cited; no numbers, because the return itself couldn't be read; flagged provisional.
import { readFileSync } from 'node:fs';
import { UNLISTED } from '@taxpresso/rules-ch';
import { RUBRICS, WEALTH_RUBRICS } from '@taxpresso/rules-tg';
import { describe, expect, it } from 'vitest';
import { filing, FORM_TG_2026, TG_PAGE_IDS, thurgauFormMap, thurgauLineOf } from '../src/index.js';

const lock = JSON.parse(
  readFileSync(new URL('../../../docs/sources/lock.json', import.meta.url), 'utf8'),
) as Record<string, { status: string }>;

describe('the Thurgau form map', () => {
  const form = FORM_TG_2026;
  const at = (key: string) => form.rubrics.find((r) => r.key === key)!;

  it('goes from the income to the deductions, the wealth and the lump sums', () => {
    expect(form.pages.map((p) => p.id)).toEqual([...TG_PAGE_IDS]);
    expect(form.pages.map((p) => p.title)).toEqual([
      'Einkünfte',
      'Abzüge und steuerbares Einkommen',
      'Vermögen',
      'Kapitalleistungen aus Vorsorge',
    ]);
  });

  it('labels, glosses, places and cites every line once', () => {
    const seen = new Set<string>();
    for (const r of form.rubrics) {
      expect(r.label && r.gloss.en && r.gloss.fr && r.gloss.de && r.gloss.it, r.key).toBeTruthy();
      expect(`${r.label} ${Object.values(r.gloss).join(' ')}`, r.key).not.toMatch(/[–—ß]/);
      // The gloss is the plain words alone: the official term is the label already.
      expect(r.gloss.en, r.key).not.toContain(r.label);
      expect(r.gloss.it, r.key).not.toContain(r.label);
      const page = form.pages.find((p) => p.id === r.page)!;
      expect(
        page.sections.map((s) => s.id),
        r.key,
      ).toContain(r.section);
      for (const id of r.source.match(/\b(?:tg|ch)-(?:na|\d{4})-[a-z0-9-]+/g) ?? ['none'])
        expect(lock[id]?.status, `${r.key} ${id}`).toBe('ok');
      expect(seen.has(r.key), `${r.key} twice`).toBe(false);
      seen.add(r.key);
    }
    expect([...UNLISTED]).toEqual([]);
  });

  it('shows no number: the return itself couldn’t be read, and that is said', () => {
    expect(form.rubrics.filter((r) => r.code !== undefined)).toEqual([]);
    expect(filing.unnumbered).toBe(true);
    expect(form).toMatchObject({ taxYear: 2026, provisional: true });
    expect(form.note?.en).toMatch(/couldn’t get Thurgau’s 2026 return/);
    expect(filing.formNote(2026)).toBe(form.note);
    expect(thurgauFormMap(2026)).toBe(form);
    expect(() => thurgauFormMap(2025)).toThrow(/No Thurgau form map/);
  });

  it('has a place for every line the Thurgau engine computes, in its column and for its person', () => {
    for (const code of Object.keys(RUBRICS)) {
      expect(at(code)?.columns, code).toEqual(['icc']);
      const person = code.endsWith('-p1') ? 'A' : code.endsWith('-p2') ? 'B' : 'household';
      expect(at(code).person, code).toBe(person);
    }
    for (const code of Object.keys(WEALTH_RUBRICS))
      expect(at(code)?.columns, code).toEqual(['wealth']);
  });

  it('puts the lines in the law’s order: the sums after what they add up', () => {
    const order = filing.formOrder(2026);
    const codes = [
      'lohn-p1',
      'lohn-p2',
      'wertschriften',
      'total-einkuenfte',
      'fahrkosten-p1',
      'saeule3a-p2',
      'nettoeinkommen',
      'krankheit',
      'reineinkommen',
      'kinderabzug',
      'steuerbares-einkommen',
      'v-wertschriften',
      'privatschulden',
      'reinvermoegen',
      'freibetrag',
      'steuerbares-vermoegen',
      'kapitalleistungen',
    ];
    const places = codes.map((c) => order(c)!);
    expect(places).not.toContain(undefined);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(order('zweiverdiener')).toBeUndefined();
  });

  it('knows the line of a document’s value, each person’s own', () => {
    expect(thurgauLineOf('salary.net', 'p2')).toBe('lohn-p2');
    expect(filing.salaryLine('p1')).toBe('lohn-p1');
    expect(thurgauLineOf('pillar3a.paid', 'p1')).toBe('saeule3a-p1');
    expect(thurgauLineOf('health.premiums', 'p2')).toBe('versicherung');
    expect(thurgauLineOf('bank.statement', 'p1')).toBeUndefined();
    for (const key of ['salary.net', 'pension.amount', 'debt.interest', 'property.tax_value'])
      expect(at(thurgauLineOf(key, 'p1')!), key).toBeDefined();
  });
});

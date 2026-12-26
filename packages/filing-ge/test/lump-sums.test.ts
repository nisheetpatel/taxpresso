// Lump sums from the 2nd pillar and pillar 3a on a form (../src/lump-sums.ts): one box for the year,
// a box per person, a line per payment with its date, a tick. Made-up amounts.
import type { LumpSumItem, TaxResult } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { buildCopyPanel, lumpSumFormItems, lumpSumRubric, lumpSumSection } from '../src/index.js';
import type { FormMap } from '../src/index.js';

const item = (person: 'p1' | 'p2', francs: number, more: Partial<LumpSumItem> = {}): LumpSumItem =>
  ({
    code: 'x',
    person,
    amount: francs * 100,
    label: { en: '', fr: '' },
    how: { en: '', fr: '' },
    sources: ['made-up p. 1'],
    pillar: 'pillar2',
    ...more,
  }) as LumpSumItem;
const result = (...items: LumpSumItem[]) =>
  ({ capital: { items } }) as unknown as Pick<TaxResult, 'capital'>;

const at = { page: 'P', section: 's', label: 'Kapitalleistungen', source: 'made-up p. 1' } as const;
const form: FormMap<string> = {
  taxYear: 2026,
  formYear: 2026,
  provisional: false,
  pages: [
    {
      id: 'P',
      title: 'Seite 1',
      gloss: { en: 'Page 1', fr: 'Page 1', de: 'Seite 1', it: 'Pagina 1' },
      pdfPage: 1,
      supported: true,
      sections: [lumpSumSection('s', 'Kapitalleistungen aus Vorsorge')],
      source: 'made-up p. 1',
    },
  ],
  rubrics: [
    lumpSumRubric({ ...at, key: 'sum', what: 'total', date: 'Auszahlungsdatum' }),
    lumpSumRubric({ ...at, key: 'line', what: 'each', repeats: 2, date: 'Auszahlungsdatum' }),
    lumpSumRubric({ ...at, key: 'who', what: 'total', parts: ['A', 'B'] }),
    lumpSumRubric({ ...at, key: 'tick', what: 'tick', parts: ['A', 'B'] }),
  ],
};
const panel = (r: Pick<TaxResult, 'capital'>, places: Parameters<typeof lumpSumFormItems>[1]) => {
  const p = buildCopyPanel({ form, items: lumpSumFormItems(r, places), lang: 'en' });
  expect(p.unplaced).toEqual([]);
  return p.sections.flatMap((s) => s.groups.flatMap((x) => x.rows));
};

describe('lump sums on a form', () => {
  const two = result(
    item('p1', 190_000, { id: 'a', date: '2026-03-31' }),
    item('p2', 60_000, { id: 'b', date: '2026-05-15', pillar: 'pillar3a' }),
  );

  it('adds them up in one box, with a date only when there is one payment', () => {
    const rows = panel(two, () => [{ code: 'sum', person: 'household' }]);
    expect(rows.map((x) => x.copy)).toEqual(['250000']);
    expect(rows[0]!.fields).toEqual([]);
    const one = panel(result(two.capital!.items[0]!), () => [{ code: 'sum', person: 'household' }]);
    expect(one[0]!.fields.map((f) => f.value)).toEqual(['31.03.2026']);
  });

  it('gives each payment its line and its date', () => {
    const rows = panel(two, () => [{ code: 'line', person: 'household', each: true }]);
    expect(rows.map((x) => [x.copy, x.fields[0]?.value])).toEqual([
      ['190000', '31.03.2026'],
      ['60000', '15.05.2026'],
    ]);
  });

  it('keeps each person’s apart, and ticks once per person', () => {
    const rows = panel(two, () => [{ code: 'who' }, { code: 'tick', tick: true }]);
    expect(rows.map((x) => [x.key, x.part?.id, x.copy, x.tick])).toEqual([
      ['who', 'A', '190000', undefined],
      ['who', 'B', '60000', undefined],
      ['tick', 'A', undefined, true],
      ['tick', 'B', undefined, true],
    ]);
  });

  it('is not final while an amount waits for your OK, and gives nothing without a lump sum', () => {
    const open = lumpSumFormItems(result(item('p1', 10, { needsOk: true })), () => [
      { code: 'who' },
    ]);
    expect(open[0]!.status).toBe('extracted');
    expect(lumpSumFormItems({}, () => [{ code: 'who' }])).toEqual([]);
  });
});

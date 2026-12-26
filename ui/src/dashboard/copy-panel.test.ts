// "Copy values" (SPEC.md 10.5): while typing into the official declaration, the next value, where it
// goes, copy, tick. What the form works out itself stays folded, a code never looks like an amount.
import { describe, expect, it } from 'vitest';
import { CopyButton, CopyPanel, EnteredTick, typedLines } from './CopyPanel';
import { all, expander, ofType, textOf, type El } from './test-tree';
import type { State } from './types';
import type { CopyPanelRow } from './types-copy';

const row = (change: Partial<CopyPanelRow> & { id: string }): CopyPanelRow => ({
  key: change.id,
  ref: '52.00',
  code: '52.00',
  label: 'Primes d’assurances',
  gloss: 'Insurance premiums',
  person: 'household',
  columns: [],
  role: 'input',
  format: 'money',
  copy: '6286',
  centimes: 628_600,
  rounded: false,
  fields: [],
  status: 'stated',
  final: true,
  enterable: true,
  entered: false,
  documents: [],
  source: '',
  ...change,
});
const icc = { id: 'icc', label: 'ICC', gloss: 'cantonal' };
const ifd = { id: 'ifd', label: 'IFD', gloss: 'federal' };

const panelOf = (rows: CopyPanelRow[]) => {
  const typed = rows.filter((r) => r.enterable);
  const state = {
    people: [{ id: 'p1', label: 'You' }],
    canton: { code: 'GE' },
    copyPanel: {
      taxYear: 2025,
      formYear: 2025,
      provisional: false,
      sections: [
        {
          page: '4',
          title: 'Déductions',
          gloss: 'Deductions',
          pdfPage: 4,
          groups: [{ section: '52', title: 'Assurances', gloss: 'Insurance', rows }],
          entered: typed.filter((r) => r.entered).length,
          total: typed.length,
          pending: 0,
        },
      ],
      entered: typed.filter((r) => r.entered).length,
      total: typed.length,
      pending: 0,
      unplaced: [],
      couple: false,
      waiting: [],
    },
  } as unknown as State;
  const act = () => Promise.resolve(true);
  return expander(new Set([CopyButton, EnteredTick]))(CopyPanel({ state, lang: 'en', act }));
};
const byClass = (tree: Parameters<typeof all>[0], cls: string) =>
  all(tree, (e: El) => {
    const c = e.props.class;
    return typeof c === 'string' && c.split(' ').includes(cls);
  });

describe('typedLines', () => {
  it('puts the cantonal and the federal value of one code on one line', () => {
    const lines = typedLines([
      row({ id: 'a', columns: [icc] }),
      row({ id: 'b', columns: [ifd], copy: '1800' }),
      row({ id: 'c', ref: '53.00', code: '53.00', label: 'Frais médicaux' }),
    ]);
    expect(lines.map((l) => l.map((r) => r.id))).toEqual([['a', 'b'], ['c']]);
  });

  it('keeps two people, two parts and rows with fields apart', () => {
    const part = (id: 'A' | 'B') => ({ id, label: `Contr. ${id}`, gloss: '' });
    const lines = typedLines([
      row({ id: 'a', part: part('A') }),
      row({ id: 'b', part: part('B') }),
      row({ id: 'c', fields: [{ id: 'x', label: 'Nom', value: 'Dupont' }] }),
      row({ id: 'd', fields: [{ id: 'y', label: 'Nom', value: 'Dupont' }] }),
    ]);
    expect(lines).toHaveLength(4);
  });
});

describe('Copy values', () => {
  const rows = [
    row({ id: 't', ref: '50.00', code: '50.00', label: 'Total', role: 'total', enterable: false }),
    row({ id: 'a', columns: [icc] }),
    row({ id: 'b', columns: [ifd], copy: '1800', entered: true }),
  ];

  it('shows what to type, and folds what the form works out itself', () => {
    const tree = panelOf(rows);
    const checks = byClass(tree, 'cp-checks')[0]!;
    expect(checks.type).toBe('details');
    expect(checks.props.open).toBeFalsy();
    expect(textOf(ofType([checks], 'summary')[0]!)).toBe('What the form works out itself (1)');
    expect(textOf(byClass(tree, 'cp-lines')[0]!)).not.toContain('Total');
    expect(textOf(checks)).toContain('Total');
  });

  it('labels each value of a line with its column, next to its own copy button and tick', () => {
    const entries = byClass(byClass(panelOf(rows), 'cp-lines'), 'cp-entry');
    expect(entries.map(textOf)).toEqual(['ICC6286', 'IFD1800']);
    for (const e of entries) {
      expect(ofType([e], 'CopyButton')).toHaveLength(1);
      expect(ofType([e], 'EnteredTick')).toHaveLength(1);
    }
  });

  it('says a code is a code, and how far the user is', () => {
    const tree = panelOf(rows);
    expect(byClass(tree, 'cp-code').map(textOf)).toContain('Code 52.00');
    const bar = byClass(tree, 'cp-progress')[0]!;
    expect(textOf(bar)).toContain('1 of 2 entered');
  });

  it('gives no copy button and no tick to a value that is not final', () => {
    const tree = panelOf([
      row({ id: 'x', status: 'extracted', final: false, enterable: false, columns: [] }),
    ]);
    expect(ofType(tree, 'CopyButton')).toHaveLength(0);
    expect(ofType(tree, 'EnteredTick')).toHaveLength(0);
    expect(textOf(tree)).toContain('Needs your OK');
  });
});

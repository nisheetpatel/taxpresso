// The values to type on the Neuchâtel return, from Neuchâtel's engine, laid out by the shared copy
// panel: every value finds its line, each person's in their column down to 2.6 and both added up
// after that, the annexes' totals carried to page 2. Synthetic households only.
import { buildCopyPanel, type CopyRow } from '@taxpresso/filing-ge';
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { rules, type NeuchatelCantonal } from '@taxpresso/rules-ne';
import { describe, expect, it } from 'vitest';
import {
  filing,
  FORM_NE_2026,
  NE_COPY_LABELS,
  neuchatelFormItems,
  neuchatelLineOf,
} from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/** The Robert family of Le Locle: two salaries, two children, a crèche, savings, a loan. */
const ROBERT: HouseholdInput<NeuchatelCantonal> = {
  taxYear: 2026,
  commune: 6436,
  civilStatus: 'married',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: chf(95_000), socialContributions: chf(6_080), pensionFund: chf(5_200) },
      ],
      pillar3a: chf(7_258),
      commuteCost: chf(900),
      commuteMode: { by: 'public_transport' },
      mealDays: 200,
      trainingCosts: chf(1_500),
    },
    {
      id: 'p2',
      employments: [
        { gross: chf(42_000), socialContributions: chf(2_690), pensionFund: chf(1_500) },
      ],
      pillar3a: chf(2_000),
      commuteMode: { by: 'bike' },
    },
  ],
  children: [{ custody: 'full', childcare: chf(9_000) }, { custody: 'full' }],
  household: {
    debtInterest: chf(1_200),
    debts: chf(40_000),
    healthPremiums: chf(9_000),
    donations: chf(500),
  },
  movable: [{ owner: 'p1', value: chf(240_000), income: chf(1_200) }],
  cantonal: { children: [{ band: 'under4' }, { band: 'from14' }] },
};

function panel(input: HouseholdInput<NeuchatelCantonal>) {
  const result = rules.computeReturn(input);
  const items = neuchatelFormItems(result);
  const built = buildCopyPanel({
    form: FORM_NE_2026,
    items,
    lang: 'en',
    labels: NE_COPY_LABELS,
  });
  const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
  const row = (page: string, code: string) =>
    rows.filter((r) => r.id.startsWith(`${page}|${code}|`));
  return { result, items, built, rows, row };
}

const copies = (rs: readonly CopyRow[]) => rs.map((r) => r.copy);
const amount = (l: { amount: number }) => String(l.amount / 100);

describe('the values to type on the Neuchâtel return', () => {
  it('places every value the engine gives, in the form’s order, each person in their column', () => {
    const { result, built, row } = panel(ROBERT);
    expect(result.unsupported).toEqual([]);
    expect(result.icc && result.ifd).toBeTruthy();
    expect(built.unplaced).toEqual([]);
    expect(built.provisional).toBe(true);
    const icc = result.icc!;
    expect(row('P2', '1.11').map((r) => `${r.part?.label}: ${r.copy}`)).toEqual([
      'Contribuable colonne A: 83720',
      'Contribuable colonne B: 37810',
    ]);
    // Page 2's own totals of the two columns.
    expect(copies(row('P2', '2.6'))).toEqual(['83720', '37810']);
    expect(copies(row('P2', '2.7'))).toEqual(['37810']);
    // Annex 2, person by person: the bus paid and the bike's flat amount; both 3a.
    expect(copies(row('A2', 'A2-A'))).toEqual(['900', '700']);
    expect(copies(row('A2', 'A2-B'))).toEqual(['3000']);
    expect(copies(row('A2', 'A2-3A'))).toEqual(['7258', '2000']);
    // ... and one amount each on page 2: 7,258 + 2,000; travel, lunches and other costs added up.
    expect(copies(row('P2', '6.1'))).toEqual(['9258']);
    // Other costs: 3 % of 83,720 = 2,511.60, to the franc 2,512, and at least 2,000 for 37,810.
    expect(copies(row('A2', 'A2-C'))).toEqual(['2512', '2000']);
    expect(copies(row('P2', '6.4'))).toEqual([String(900 + 3_000 + 2_512 + 700 + 2_000)]);
    // The annexes' totals, and the lines they carry to.
    expect(row('A1', 'A1-T').map((r) => `${r.columns[0]!.label} ${r.copy}`)).toEqual([
      'Revenu 1200',
      'Fortune 240000',
    ]);
    expect(row('P2', '3.1').map((r) => `${r.columns[0]!.label} ${r.copy}`)).toEqual([
      'Revenu 1200',
      'Fortune 240000',
    ]);
    expect(row('P2', '6.2').map((r) => `${r.columns[0]!.label} ${r.copy}`)).toEqual([
      'Revenu 1200',
      'Fortune 40000',
    ]);
    // The totals of the return add up to what the engine taxes.
    expect(copies(row('P2', '5.5'))).toEqual(['122730', '240000']);
    expect(copies(row('P2', '6.16'))[1]).toBe('200000');
    expect(copies(row('P2', '11'))).toEqual([
      amount(icc.taxableIncome),
      amount(icc.wealth.taxableWealth),
    ]);
    // No federal value: the return has no federal part.
    expect(built.sections.map((s) => s.page)).toEqual(['A1', 'A2', 'P2']);
  });

  it('adds up: 5.5 less 6.15 is 6.16, less 6.17 and 6.18 is 6.19, less 7.4 the taxable income', () => {
    const { items } = panel(ROBERT);
    const v = (code: string) =>
      items.find((i) => i.code === code && i.column === 'icc')?.amount ?? 0;
    // Each line drops its centimes, so a sum can be a franc off.
    const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1_00);
    near(v('5.5') - v('6.15'), v('6.16'));
    near(v('6.16') - v('6.17') - v('6.18'), v('6.19'));
    const taxed = v('6.19') - v('7.4');
    expect(Math.floor(taxed / 100_00) * 100_00).toBe(v('11'));
  });

  it('leaves column B empty for one person', () => {
    const { row, built } = panel({
      ...ROBERT,
      civilStatus: 'single',
      people: [ROBERT.people[0]!],
      children: [],
      cantonal: {},
    });
    expect(built.unplaced).toEqual([]);
    expect(row('P2', '1.11').map((r) => r.part?.label)).toEqual(['Contribuable colonne A']);
    expect(row('P2', '2.7')).toEqual([]);
  });

  it('gives nothing to type when the lines can’t be computed', () => {
    const r = rules.computeReturn({
      ...ROBERT,
      children: [{ custody: 'shared' }],
      cantonal: { children: [{ band: 'under4' }] },
    });
    expect(r.unsupported.length).toBeGreaterThan(0);
    expect(r.icc ?? r.form).toBeNull();
    expect(neuchatelFormItems(r)).toEqual([]);
  });

  it('answers the generic views: lines, order, the note, the words for the assistant', () => {
    expect(filing.canton).toBe('NE');
    expect(neuchatelLineOf('salary.gross')).toBe('1.11');
    expect(neuchatelLineOf('avs.contributions_year', 'p1')).toBe('1.21');
    expect(neuchatelLineOf('avs.contributions_year', 'p2')).toBe('1.22');
    expect(neuchatelLineOf('unknown.key')).toBeUndefined();
    expect(filing.lineOf('pillar3a.paid', 'p2')).toBe('A2-3A');
    expect(filing.salaryLine('p2')).toBe('1.11');
    const order = filing.formOrder(2026);
    expect(order('A1-T')! < order('1.11')!).toBe(true);
    expect(order('2.6')! < order('3.1')!).toBe(true);
    expect(order('6.9')! < order('6.10')!).toBe(true);
    expect(order('7.2')! < order('11')!).toBe(true);
    expect(filing.formNote(2026)?.en).toMatch(/2026 guide and Clic&Tax 2026/);
    expect(filing.words.guide).toMatch(/Clic&Tax is not a web page/);
    expect(filing.checksPdf).toBe(false);
    expect(filing.formValues!(rules.computeReturn(ROBERT)).length).toBeGreaterThan(20);
  });
});

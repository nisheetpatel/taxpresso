// The values to type on the Lucerne return, from Lucerne's engine, laid out by the shared copy
// panel: every value finds its line, form B's totals reach page 3, the securities list's lines reach
// 150, and the Ergänzungsblatt's lines are there to check. Synthetic households only.
import { buildCopyPanel, type CopyRow } from '@taxpresso/filing-ge';
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { rules, type LucerneCantonal } from '@taxpresso/rules-lu';
import { describe, expect, it } from 'vitest';
import {
  filing,
  FORM_LU_2026,
  LU_COPY_LABELS,
  lucerneFormItems,
  lucerneLineOf,
} from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/** The Meier family of Kriens: two salaries, two children, a crèche for the younger, savings. */
const MEIER: HouseholdInput<LucerneCantonal> = {
  taxYear: 2026,
  commune: 'Kriens',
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
      commuteMode: { by: 'bike' },
      trainingCosts: chf(800),
    },
  ],
  children: [
    { custody: 'full', under14: false },
    { custody: 'full', under14: true },
  ],
  household: { healthPremiums: chf(11_400), childcare: chf(12_000) },
  movable: [{ owner: 'p1', value: chf(240_000), income: chf(1_200) }],
  cantonal: {
    church: { p1: 'catholic', p2: 'none', children: ['catholic', 'none'] },
    children: [
      { under14: false, livesWithYou: true },
      { under14: true, livesWithYou: true },
    ],
  },
};

function panel(input: HouseholdInput<LucerneCantonal>) {
  const result = rules.computeReturn(input);
  const items = lucerneFormItems(result);
  const built = buildCopyPanel({ form: FORM_LU_2026, items, lang: 'en', labels: LU_COPY_LABELS });
  const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
  const row = (page: string, code: string) =>
    rows.filter((r) => r.id.startsWith(`${page}|${code}|`));
  return { result, items, built, rows, row };
}

const copies = (rs: readonly CopyRow[]) => rs.map((r) => r.copy);
const amount = (l: { amount: number }) => String(Math.abs(l.amount) / 100);

describe('the values to type on the Lucerne return', () => {
  it('places every value the engine gives, in the form’s order', () => {
    const { result, built, row } = panel(MEIER);
    expect(result.icc && result.ifd).toBeTruthy();
    expect(built.unplaced).toEqual([]);
    const icc = result.icc!;
    const at = (code: string, person = 'household') =>
      icc.items.find((i) => i.code === code && i.person === person)!;
    // Form B and its totals, which page 3 takes as they are.
    expect(copies(row('B', '208t'))).toEqual(['900']);
    expect(copies(row('B', '209t'))).toEqual(['700']);
    const formB1 = ['208t', '212', '220'].reduce((s, c) => s + at(c, 'p1').amount, 0);
    expect(copies(row('B', '238'))).toEqual([String(-formB1 / 100)]);
    expect(copies(row('S3', '238'))).toEqual([String(-formB1 / 100)]);
    expect(row('S3', '239')).toHaveLength(1);
    // The securities list: gross income and the flat costs, their difference on page 2 (150).
    expect(copies(row('WV', 'WV4'))).toEqual(['1200']);
    expect(copies(row('WV', 'WV6'))).toEqual(['720']);
    expect(copies(row('S2', '150'))).toEqual(['480']);
    expect(copies(row('S2', '100'))).toEqual(['83720']);
    expect(copies(row('S2', '199'))).toEqual([amount(icc.grossIncome)]);
    // Page 3: training per person and both together (250); the totals.
    expect(copies(row('S3', '248'))).toEqual(['1500']);
    expect(copies(row('S3', '249'))).toEqual(['800']);
    expect(copies(row('S3', '250'))).toEqual(['2300']);
    expect(copies(row('S3', '299'))).toEqual([amount(icc.totalDeductions)]);
    expect(copies(row('S3', '310'))).toEqual([amount(icc.incomeAfterDeductions)]);
    // The crèche, given for the household, is the younger child's (one child under 14).
    expect(copies(row('S3', '360'))).toEqual(['12000']);
    expect(copies(row('S3', '380'))).toEqual([amount(icc.taxableIncome)]);
    // The wealth page.
    expect(copies(row('S4', '400'))).toEqual(['240000']);
    expect(copies(row('S4', '480'))).toEqual([amount(icc.wealth.taxableWealth)]);
    // The Ergänzungsblatt, in the federal column: 310 carried, the federal lines, its total 23.
    expect(row('EB', 'E1').map((r) => r.columns.map((c) => c.id).join('+'))).toEqual(['ifd']);
    expect(copies(row('EB', 'E1'))).toEqual([amount(icc.incomeAfterDeductions)]);
    expect(copies(row('EB', 'E23'))).toEqual([amount(result.ifd!.taxableIncome)]);
    // In the form's order: form B first, then the securities list, pages 2 to 4, the sheet.
    expect(built.sections.map((s) => s.page)).toEqual(['B', 'WV', 'S2', 'S3', 'S4', 'EB']);
  });

  it('gives nothing to type when the cantonal tax is not computed', () => {
    // The church tax asked, the children's confessions not answered: not computed (fail closed).
    const r = rules.computeReturn({
      ...MEIER,
      cantonal: { ...MEIER.cantonal, church: { p1: 'catholic', p2: 'none' } },
    });
    expect(r.icc).toBeNull();
    expect(lucerneFormItems(r)).toEqual([]);
  });

  it('answers the generic views: lines, order, the 2026 note, the words for Claude', () => {
    expect(filing.canton).toBe('LU');
    expect(lucerneLineOf('salary.gross', 'p2')).toBe('101');
    expect(lucerneLineOf('pillar3a.paid', 'p1')).toBe('260');
    expect(lucerneLineOf('childcare.costs', 'household')).toBe('360');
    expect(lucerneLineOf('unknown.key', 'p1')).toBeUndefined();
    expect(filing.salaryLine('p1')).toBe('100');
    const order = filing.formOrder(2026);
    expect(order('238')! < order('100')!).toBe(true);
    expect(order('100')! < order('199')!).toBe(true);
    expect(order('199')! < order('248')!).toBe(true);
    expect(order('380')! < order('400')!).toBe(true);
    expect(order('480')! < order('E1')!).toBe(true);
    expect(filing.formNote(2025)).toBeUndefined();
    expect(filing.formNote(2026)?.en).toMatch(/2026 Lucerne forms as the 2026 guide prints them/);
    expect(filing.words.guide).toMatch(/eSteuern\.LU/);
    expect(filing.checksPdf).toBe(false);
    expect(filing.formValues!(rules.computeReturn(MEIER)).length).toBeGreaterThan(20);
  });
});

describe('the home its owners live in, on form L', () => {
  const owner = (upkeep?: number) =>
    panel({
      ...MEIER,
      home: {
        kind: 'flat',
        owner: 'household',
        built: 2005,
        taxValue: { value: 596_871_00 },
        rentalValue: { value: 34_398_00 },
        facts: { valued: 2023 },
        ...(upkeep ? { upkeep: { value: upkeep * 100 } } : {}),
      },
    });

  it('part A, the flat deduction and 75 % of the value, carried to 190 and 420', () => {
    // The guide's example: 34,398, less 10,319; 75 % of 596,871 (lu-2026-guide-wegleitung p. 18).
    const { built, row } = owner();
    expect(built.unplaced).toEqual([]);
    expect(built.sections.map((s) => s.page)).toEqual(['B', 'WV', 'L', 'S2', 'S3', 'S4', 'EB']);
    const l = (k: string) => copies(row('L', k));
    expect(['L-schatzungsjahr', 'L-schatzung', 'L-ansatz', 'L-A1', 'L-A10', 'L-A'].map(l)).toEqual([
      ['2023'],
      ['34398'],
      ['100,0 %'],
      ['34398'],
      ['10319'],
      ['24079'],
    ]);
    expect([l('L-B1'), l('L-B2')]).toEqual([['4816'], []]);
    expect([l('L-kataster'), l('L-C')]).toEqual([['596871'], ['447653']]);
    expect(copies(row('S2', '190'))).toEqual(['19263']);
    expect(copies(row('S4', '420'))).toEqual(['447653']);
  });

  it('the actual costs, a loss with its sign', () => {
    const { row } = owner(40_000);
    expect(copies(row('L', 'L-B2'))).toEqual(['40000']);
    expect(copies(row('S2', '190'))).toEqual(['-15921']);
  });
});

describe('a business (110 to 115, 145, 290, 430, 431 and 462)', () => {
  const show = (business: object) =>
    panel({
      ...MEIER,
      people: [
        MEIER.people[0]!,
        { id: 'p2', business: { turnover: chf(90_000), costsOther: chf(31_000), ...business } },
      ],
      household: { ...MEIER.household, debts: chf(3_000) },
    });

  it('puts the result, the losses, the allowances and the wealth on their lines', () => {
    const { built, row, result } = show({
      avsYear: chf(5_000),
      familyAllowances: chf(2_760),
      currentAssets: chf(12_000),
      liabilities: chf(20_000),
      priorLosses: { cantonal: chf(6_000), federal: chf(4_000) },
    });
    // The difference of 2,000 between the two taxes' losses is on no line of the federal sheet.
    expect(built.unplaced).toEqual([]);
    expect(copies(row('S2', '111'))).toEqual(['54000']);
    expect(copies(row('S2', '145'))).toEqual(['2760']);
    expect(copies(row('S3', '290'))).toEqual(['6000']);
    expect(copies(row('S4', '431'))).toEqual(['12000']);
    expect(copies(row('S4', '462'))).toEqual(['23000']);
    expect(copies(row('EB', 'E7'))).toEqual([amount(result.ifd!.subtotal)]);
  });

  it('keeps the minus sign of a loss, and names the lines of its documents', () => {
    const { row } = show({ turnover: chf(20_000) });
    expect(copies(row('S2', '111'))).toEqual(['-11000']);
    expect(lucerneLineOf('avs.contributions_year', 'p2')).toBe('111');
    expect(lucerneLineOf('avs.family_allowances', 'p1')).toBe('145');
  });
});

// The values to type on the Jura return, from Jura's engine, laid out by the shared copy panel:
// every value finds its line, the spouse's on the C codes. Synthetic households only.
import { buildCopyPanel, type CopyRow } from '@taxpresso/filing-ge';
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { rules, type JuraCantonal } from '@taxpresso/rules-ju';
import { describe, expect, it } from 'vitest';
import { filing, FORM_JU_2026, JU_COPY_LABELS, juraFormItems, juraLineOf } from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/** The Beuret family of Porrentruy: two salaries, two children, a crèche, savings, a loan. */
const BEURET: HouseholdInput<JuraCantonal> = {
  taxYear: 2026,
  commune: 6800,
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
      trainingCosts: chf(500),
    },
  ],
  children: [{ custody: 'full' }, { custody: 'full' }],
  household: {
    childcare: chf(9_000),
    debtInterest: chf(1_200),
    debts: chf(40_000),
    healthPremiums: chf(9_600),
    healthSubsidy: chf(600),
    medicalCosts: chf(9_000),
    donations: chf(500),
    otherIncome: chf(800),
  },
  movable: [{ owner: 'p1', value: chf(240_000), income: chf(1_200) }],
  cantonal: {
    church: { p1: 'catholic', p2: 'catholic' },
    workRate: { p1: 100, p2: 50 },
    children: [
      { age: 'child', under14: false },
      { age: 'child', under14: true },
    ],
  },
};

function panel(input: HouseholdInput<JuraCantonal>) {
  const result = rules.computeReturn(input);
  const items = juraFormItems(result);
  const built = buildCopyPanel({
    form: FORM_JU_2026,
    items,
    lang: 'en',
    labels: JU_COPY_LABELS,
  });
  const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
  const at = (code: string) => rows.filter((r) => r.code === code).map((r) => r.copy);
  return { result, items, built, rows, at };
}
const amount = (l: { amount: number }) => String(Math.abs(l.amount) / 100);

describe('the values to type on the Jura return', () => {
  const { result, built, rows, at } = panel(BEURET);
  const icc = result.icc!;

  it('places every value the engine gives, page by page', () => {
    expect(result.unsupported).toEqual([]);
    expect(built.unplaced).toEqual([]);
    expect(built.provisional).toBe(true);
    expect(built.sections.map((s) => s.page)).toEqual(['P2', 'P3', 'P4']);
  });

  it('the income, the spouse’s on the C lines, and the two columns’ totals', () => {
    expect([at('100'), at('100C')]).toEqual([['83720'], ['37810']]);
    expect(at('340')).toEqual(['1200']);
    // Nobody says whose it is: on the taxpayer's line.
    expect(at('400')).toEqual(['800']);
    expect([at('480'), at('480C')]).toEqual([['85720'], ['37810']]);
    expect(at('490')).toEqual([amount(icc.grossIncome)]);
    expect(icc.grossIncome.amount).toBe((85_720 + 37_810) * 100);
  });

  it('the insurance line by line, then what counts', () => {
    expect([at('5250'), at('5252'), at('5254'), at('5256'), at('5259')]).toEqual([
      ['9600'],
      ['600'],
      [],
      [],
      ['9000'],
    ]);
    // 6,800 + 2 x 1,020 = 8,840.
    expect(at('525')).toEqual(['8840']);
  });

  it('the medical costs, 5 % of the net income I and what is left', () => {
    const net = Math.abs(icc.netIncome.amount) / 100;
    expect(at('570')).toEqual(['9000']);
    expect(at('560')).toEqual([String(net)]);
    expect(Number(at('570')[0]) - Number(at('575')[0])).toBe(Number(at('580')[0]));
  });

  it('one line for the training of both', () => {
    expect(at('549')).toEqual(['2000']);
  });

  it('the totals and the wealth', () => {
    expect(at('590')).toEqual([amount(icc.incomeAfterCosts)]);
    expect(at('690')).toEqual([amount(icc.taxableIncome)]);
    expect([at('740'), at('800'), at('790'), at('840')]).toEqual([
      ['240000'],
      ['40000'],
      ['240000'],
      ['200000'],
    ]);
    // 57,000 and 2 x 28,500: 86,000 left.
    expect([at('860'), at('870'), at('890')]).toEqual([['57000'], ['57000'], ['86000']]);
    expect(rows.every((r: CopyRow) => r.copy !== undefined)).toBe(true);
  });

  it('gives nothing to type when the lines can’t be computed', () => {
    const r = rules.computeReturn({
      ...BEURET,
      cantonal: { ...BEURET.cantonal, workRate: {} },
    });
    expect(r.form).toBeNull();
    expect(juraFormItems(r)).toEqual([]);
  });

  it('answers the generic views: lines, order, the note, the words for the assistant', () => {
    expect(filing.canton).toBe('JU');
    expect(juraLineOf('pillar3a.paid')).toBe('520');
    expect(juraLineOf('unknown.key')).toBeUndefined();
    expect(filing.lineOf('salary.gross', 'p2')).toBe('100');
    expect(filing.salaryLine('p2')).toBe('100');
    const order = filing.formOrder(2026);
    for (const [first, then] of [
      ['100', '340'],
      ['340', '500'],
      ['500', '5250'],
      ['5250', '525'],
      ['525', '690'],
      ['690', '740'],
      ['740', '905'],
    ] as const)
      expect(order(first)!, `${first} before ${then}`).toBeLessThan(order(then)!);
    expect(filing.formNote(2026)?.en).toMatch(/2025 Jura return/);
    expect(filing.words.guide).toMatch(/JuraTax/);
    expect(filing.checksPdf).toBe(false);
  });
});

describe('a home, a business and lump sums', () => {
  it('the home on 300 or 310, its value on 700', () => {
    const home = (upkeep?: number) =>
      panel({
        ...BEURET,
        home: {
          kind: 'house',
          owner: 'household',
          built: 1994,
          taxValue: chf(300_000),
          rentalValue: chf(12_000),
          ...(upkeep ? { upkeep: chf(upkeep) } : {}),
        },
      });
    const flat = home();
    expect(flat.result.unsupported).toEqual([]);
    expect(flat.at('300')).toHaveLength(1);
    expect(flat.at('310')).toEqual([]);
    expect(flat.at('700')).toEqual(['300000']);
    const works = home(30_000);
    expect(works.at('300')).toEqual([]);
    // Printed with its minus sign: typed as a positive amount.
    expect(Number(works.at('310')[0])).toBeGreaterThan(10_000);
    expect(works.built.unplaced).toEqual([]);
  });

  it('a business: its result, its own contributions and its losses on their lines', () => {
    const { result, built, at } = panel({
      ...BEURET,
      people: [
        BEURET.people[0]!,
        {
          id: 'p2',
          business: {
            turnover: chf(90_000),
            costsOther: chf(31_000),
            avsYear: chf(5_000),
            familyAllowances: chf(2_760),
            currentAssets: chf(12_000),
            liabilities: chf(20_000),
            priorLosses: { cantonal: chf(6_000), federal: chf(4_000) },
          },
        },
      ],
    });
    expect(result.unsupported).toEqual([]);
    expect(built.unplaced).toEqual([]);
    expect(at('190C')).toEqual(['2760']);
    expect(at('180C')).toEqual(['6000']);
    expect(at('735')).toEqual(['12000']);
    expect(at('810')).toEqual(['20000']);
    expect(at('140C')).toHaveLength(1);
  });

  it('a lump sum on each person’s line', () => {
    const result = rules.computeReturn({
      ...BEURET,
      capital: {
        benefits: [
          {
            person: 'p2',
            pillar: 'pillar3a',
            amount: chf(60_000),
            date: '2026-05-15',
            reason: 'retirement',
          },
        ],
      },
    });
    const items = filing.formValues!(result);
    const built = buildCopyPanel({ form: FORM_JU_2026, items, lang: 'fr', labels: JU_COPY_LABELS });
    const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
    expect(rows.filter((r) => r.key === '905').map((r) => [r.code, r.copy])).toEqual([
      ['905C', '60000'],
    ]);
  });
});

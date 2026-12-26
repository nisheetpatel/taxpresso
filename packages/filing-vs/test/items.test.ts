// The values to type on the Valais return, from the Valais engine, laid out by the shared copy panel:
// every value finds its line, the annexes' totals are carried to the return, the totals are the
// engine's, and the canton's filing side answers the generic views. Synthetic households only.
import { buildCopyPanel, type CopyRow } from '@taxpresso/filing-ge';
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { rules, type ValaisCantonal } from '@taxpresso/rules-vs';
import { describe, expect, it } from 'vitest';
import {
  filing,
  FORM_VS_2026,
  valaisFormItems,
  valaisLineOf,
  VS_COPY_LABELS,
  VS_FORM_KEYS as K,
} from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/**
 * The Imboden family of Sion (invented): two salaries, the bus and a bike to work, two children (the
 * younger in a crèche), illness costs, donations, savings and a loan.
 */
const IMBODEN: HouseholdInput<ValaisCantonal> = {
  taxYear: 2026,
  commune: 6266,
  civilStatus: 'married',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: chf(98_000), socialContributions: chf(6_272), pensionFund: chf(4_900) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: chf(1_200),
      mealDays: 180,
      pillar3a: chf(7_258),
    },
    {
      id: 'p2',
      employments: [
        { gross: chf(54_000), socialContributions: chf(3_456), pensionFund: chf(2_100) },
      ],
      commuteMode: { by: 'bike' },
      commuteCost: chf(700),
      pillar3a: chf(3_000),
      trainingCosts: chf(1_200),
    },
  ],
  children: [
    { custody: 'full', under14: true, childcare: chf(4_000) },
    { custody: 'full', under14: true },
  ],
  household: {
    healthPremiums: chf(12_800),
    medicalCosts: chf(9_500),
    donations: chf(1_500),
    debtInterest: chf(1_200),
    debts: chf(40_000),
  },
  movable: [{ owner: 'household', value: chf(220_000), income: chf(600) }],
  cantonal: {
    church: { p1: 'none', p2: 'none' },
    children: [
      { band: 'under6', under14: true },
      { band: 'from6', under14: true },
    ],
  },
};

const lay = (input: HouseholdInput<ValaisCantonal>) => {
  const result = rules.computeReturn(input);
  expect(result.unsupported).toEqual([]);
  expect(result.icc).not.toBeNull();
  const panel = buildCopyPanel({
    form: FORM_VS_2026,
    items: valaisFormItems(result),
    lang: 'en',
    labels: VS_COPY_LABELS,
  });
  expect(panel.unplaced).toEqual([]);
  const rows: CopyRow[] = panel.sections.flatMap((s) => s.groups.flatMap((x) => x.rows));
  const row = (key: string) => rows.find((r) => r.key === key);
  return { result, panel, rows, row };
};

describe('the values to type on the Valais return', () => {
  const { result, panel, row } = lay(IMBODEN);
  const icc = result.icc!;

  it('computes the household, and every value finds its line, in the form’s order', () => {
    expect(panel.sections.map((s) => s.page)).toEqual([
      'A3',
      'A4',
      'A5-1',
      'A5-2',
      'P2',
      'P3',
      'P4',
    ]);
  });

  it('adds up annexe 5 for each person and carries it to 1910 and 1920', () => {
    for (const [person, n] of [
      ['p1', '1910'],
      ['p2', '1920'],
    ] as const) {
      const parts = icc.professional.filter((i) => i.person === person);
      const total = parts.reduce((s, i) => s - i.amount, 0);
      expect(total, n).toBeGreaterThan(0);
      expect(row(`A5-${n}`)?.centimes, n).toBe(total);
      expect(row(n)?.centimes, n).toBe(total);
    }
    // The bus 1,200 (1.) and 180 meals (2.).
    expect(row('1910.1')?.centimes).toBe(chf(1_200).value);
    expect(row('1910.2')?.centimes).toBe(chf(180 * 15).value);
  });

  it('carries the annexes’ totals to the return', () => {
    expect(row('A5-310')?.centimes).toBe(row('310')?.centimes);
    expect(row('A5-310a')?.centimes).toBe(row('310a')?.centimes);
    expect(row(K.securitiesIncome)?.centimes).toBe(row('1210')?.centimes);
    expect(row(K.securitiesValue)?.centimes).toBe(row('3200')?.centimes);
    expect(row(K.privateDebts)?.centimes).toBe(row('3800')?.centimes);
    expect(row(K.privateInterest)?.centimes).toBe(row('1720')?.centimes);
  });

  it('gives the totals the engine computed, and they add up as the return says', () => {
    const n = (key: string) => row(key)?.centimes ?? 0;
    expect(n('1600')).toBe(icc.grossIncome.amount);
    expect(n('800')).toBe(n('310'));
    expect(n('800a')).toBe(n('310a'));
    expect(n('1600')).toBe(n('800') + n('800a') + n('1210'));
    expect(n('2400')).toBe(icc.netIncome.amount);
    expect(n('2400')).toBe(n('1600') - n('2300'));
    expect(n('2600')).toBe(icc.netTaxableIncome.amount);
    expect(n('4100')).toBe(icc.wealth.taxableWealth.amount);
    expect(n('4100')).toBe(n('3500') - n('4000'));
    // The two deductions the tax office works out itself are not on the return.
    expect(panel.unplaced).toEqual([]);
  });

  it('a home: annexe 2, carried to 1110 and 2920, the flat deduction or the costs', () => {
    const home = (upkeep?: number) =>
      lay({
        ...IMBODEN,
        home: {
          kind: 'flat',
          owner: 'household',
          built: 1994,
          taxValue: chf(260_000),
          rentalValue: chf(13_000),
          ...(upkeep ? { upkeep: chf(upkeep) } : {}),
        },
      }).row;
    const flat = home();
    // 20 % of 13,000 for a building over ten years old (vs-2025-guide-declaration p. 18).
    expect(
      [K.rental, K.upkeepFlat, K.upkeepActual, K.propertyNet].map((k) => flat(k)?.copy),
    ).toEqual(['13000', '2600', undefined, '10400']);
    expect(flat('1110')?.copy).toBe('10400');
    expect(flat('2920')?.copy).toBe('260000');
    // The property tax of the commune, 1 per mille of the value, is among the actual costs (annexe 2,
    // back: "Impôt foncier bâtiments et biens-fonds").
    const actual = home(20_000);
    expect([K.upkeepFlat, K.upkeepActual, K.propertyNet].map((k) => actual(k)?.copy)).toEqual([
      undefined,
      '20260',
      '-7260',
    ]);
  });

  it('a business: 100 less the AVS contributions gives 140, and its balance sheet goes to page 4', () => {
    const { row: r } = lay({
      ...IMBODEN,
      people: [
        {
          id: 'p1',
          business: {
            turnover: chf(120_000),
            costsOther: chf(41_000),
            avsYear: chf(6_000),
            currentAssets: chf(18_000),
            liabilities: chf(5_000),
          },
        },
        IMBODEN.people[1]!,
      ],
    });
    expect(
      ['100', '120', '140', '800', '3020', '3600', K.businessDebts].map((k) => r(k)?.copy),
    ).toEqual(['79000', '6000', '73000', '73000', '18000', '5000', '5000']);
  });

  it('answers the generic views: the lines of a value, the order, the words', () => {
    expect(valaisLineOf('pillar3a.paid', 'p2')).toBe('2220');
    expect(valaisLineOf('salary.gross', 'p1')).toBe('310');
    expect(filing.salaryLine('p2')).toBe('310a');
    const order = filing.formOrder(2026);
    expect(order('1910.1')! < order('310')!).toBe(true);
    expect(order('1600')! < order('2600')!).toBe(true);
    expect(filing.formNote(2026)?.en).toMatch(/2025 Valais return/);
    expect(FORM_VS_2026.pages.map((p) => p.id)).toContain(filing.words.example);
    expect(filing.words.guide).toMatch(/VSTax/);
    expect(filing.checksPdf).toBe(false);
  });
});

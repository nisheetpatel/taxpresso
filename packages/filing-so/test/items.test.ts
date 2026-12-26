// The values to type on the Solothurn return, from Solothurn's engine, laid out by the shared copy
// panel: every value finds its line, each person's apart, deductions without a sign, no federal
// column, and nothing at all when the cantonal tax isn't computed. Synthetic households only.
import { buildCopyPanel, lumpSumFormItems } from '@taxpresso/filing-ge';
import { BUSINESS_OUTSIDE, type HouseholdInput, type TaxResult } from '@taxpresso/rules-ch';
import { rules, type SolothurnCantonal } from '@taxpresso/rules-so';
import { describe, expect, it } from 'vitest';
import {
  filing,
  FORM_SO_2026,
  SO_COPY_LABELS,
  SO_LUMP_SUMS,
  solothurnFormItems,
  solothurnLineOf,
} from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/** The Lerch family of Olten: two salaries, two children, a crèche, savings, a mixed couple. */
const LERCH: HouseholdInput<SolothurnCantonal> = {
  taxYear: 2026,
  commune: 2581,
  civilStatus: 'married',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: chf(100_000), socialContributions: chf(6_400), pensionFund: chf(6_000) },
      ],
      pillar3a: chf(7_258),
      commuteCost: chf(1_200),
      commuteMode: { by: 'public_transport' },
      mealDays: 200,
    },
    {
      id: 'p2',
      employments: [{ gross: chf(40_000), socialContributions: chf(2_560) }],
      commuteMode: { by: 'bike' },
    },
  ],
  children: [{ custody: 'full' }, { custody: 'full' }],
  household: { healthPremiums: chf(12_000), donations: chf(600) },
  movable: [{ owner: 'p1', value: chf(240_000), income: chf(300) }],
  cantonal: {
    church: { p1: 'catholic', p2: 'reformed', children: ['catholic', 'catholic'] },
    childAges: ['under14', 'under16'],
  },
};

function panel(input: HouseholdInput<SolothurnCantonal>) {
  const result = rules.computeReturn(input);
  const items = solothurnFormItems(result);
  const built = buildCopyPanel({ form: FORM_SO_2026, items, lang: 'en', labels: SO_COPY_LABELS });
  const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
  const row = (key: string) => rows.filter((r) => r.key === key);
  return { result, items, built, rows, row };
}

describe('the values to type on the Solothurn return', () => {
  it('places every value the engine gives, in the order of the law, without a number', () => {
    const { result, built, rows, row } = panel(LERCH);
    expect(result.icc).not.toBeNull();
    expect(built.unplaced).toEqual([]);
    expect(built.sections.map((s) => s.page)).toEqual(['EK', 'AB', 'SO', 'VM']);
    expect(rows.filter((r) => r.code !== undefined)).toEqual([]);
    expect(row('lohn').map((r) => [r.part?.label, r.copy])).toEqual([
      ['Person 1', '87600'],
      ['Person 2', '37440'],
    ]);
    expect(row('saeule3a').map((r) => [r.part?.label, r.copy])).toEqual([['Person 1', '7258']]);
    expect(row('spenden').map((r) => [r.label, r.gloss, r.copy])).toEqual([
      ['Freiwillige Leistungen an gemeinnützige Institutionen', 'Donations', '600'],
    ]);
    expect(row('kinderabzug')[0]).toMatchObject({ role: 'computed', enterable: false });
    const icc = result.icc!;
    expect(row('einkuenfte')[0]?.centimes).toBe(icc.grossIncome.amount);
    expect(row('abzuege')[0]?.centimes).toBe(-icc.totalDeductions.amount);
    expect(row('steuerbares-einkommen')[0]?.centimes).toBe(icc.taxableIncome.amount);
    expect(row('wertschriften-vermoegen')[0]?.copy).toBe('240000');
    expect(row('steuerbares-vermoegen')[0]?.centimes).toBe(icc.wealth.taxableWealth.amount);
    // Nothing federal to type.
    expect(new Set(rows.flatMap((r) => r.columns.map((c) => c.id)))).toEqual(
      new Set(['amount', 'wealth']),
    );
  });

  it('leaves the wealth out when there is none, and gives nothing when the tax stops', () => {
    expect(panel({ ...LERCH, movable: [] }).built.sections.map((s) => s.page)).toEqual([
      'EK',
      'AB',
      'SO',
    ]);
    const [first, ...others] = LERCH.people;
    const stopped = rules.computeReturn({
      ...LERCH,
      people: [{ ...first!, business: { refused: [BUSINESS_OUTSIDE.farm!] } }, ...others],
    });
    expect(stopped.icc).toBeNull();
    expect(solothurnFormItems(stopped)).toEqual([]);
  });

  it('puts the home its owners live in on its lines', () => {
    // Built in 1990: a flat 20 % of 14,000 is 2,800, above the 2,000 of invoices.
    const { built, row } = panel({
      ...LERCH,
      household: { ...LERCH.household, debts: chf(400_000), debtInterest: chf(6_000) },
      home: {
        kind: 'house',
        owner: 'household',
        built: 1990,
        rentalValue: chf(14_000),
        taxValue: chf(180_000),
        upkeep: chf(2_000),
      },
    });
    expect(built.unplaced).toEqual([]);
    expect(row('mietwert')[0]?.copy).toBe('14000');
    expect(row('liegenschaft-unterhalt')[0]?.copy).toBe('2800');
    expect(row('schuldzinsen')[0]?.copy).toBe('6000');
    expect(row('liegenschaft')[0]?.copy).toBe('180000');
    expect(row('schulden')[0]?.copy).toBe('400000');
  });

  it('keeps a business’s loss with its minus sign, its losses and allowances apart', () => {
    const { result, built, row } = panel({
      ...LERCH,
      people: [
        LERCH.people[0]!,
        {
          id: 'p2',
          business: {
            turnover: chf(20_000),
            costsOther: chf(31_000),
            familyAllowances: chf(2_580),
            currentAssets: chf(12_000),
            liabilities: chf(2_000),
          },
        },
      ],
    });
    expect(result.unsupported).toEqual([]);
    expect(built.unplaced).toEqual([]);
    expect(row('selbstaendig').map((r) => [r.part?.label, r.copy])).toEqual([
      ['Person 2', '-11000'],
    ]);
    expect(row('familienzulagen')[0]?.copy).toBe('2580');
    expect(row('geschaeftsvermoegen')[0]?.copy).toBe('10000');
  });

  it('gives each lump sum its own line, for the person who received it', () => {
    const result = rules.computeReturn({
      ...LERCH,
      capital: {
        benefits: [
          {
            person: 'p1',
            pillar: 'pillar2',
            amount: chf(200_000),
            date: '2026-06-01',
            reason: 'retirement',
          },
          {
            person: 'p2',
            pillar: 'pillar3a',
            amount: chf(50_000),
            date: '2026-06-01',
            reason: 'retirement',
          },
        ],
      },
    });
    const items = lumpSumFormItems(result as TaxResult, SO_LUMP_SUMS);
    const built = buildCopyPanel({ form: FORM_SO_2026, items, lang: 'de', labels: SO_COPY_LABELS });
    expect(built.unplaced).toEqual([]);
    const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
    expect(rows.map((r) => [r.label, r.part?.label, r.copy])).toEqual([
      ['Kapitalleistungen aus Vorsorge', 'Person 1', '200000'],
      ['Kapitalleistungen aus Vorsorge', 'Person 2', '50000'],
    ]);
  });

  it('answers the generic views: lines, order, note, words', () => {
    expect(filing).toMatchObject({ canton: 'SO', checksPdf: false, unnumbered: true });
    expect(filing.formNote(2026)?.en).toMatch(/doesn’t have Solothurn’s form/);
    const order = filing.formOrder(2026);
    expect(order('lohn')! < order('fahrkosten')!).toBe(true);
    expect(order('fahrkosten')! < order('kinderabzug')!).toBe(true);
    expect(order('kinderabzug')! < order('schulden')!).toBe(true);
    expect(order('99')).toBeUndefined();
    expect(filing.salaryLine('p2')).toBe('lohn');
    for (const key of ['pillar3a.paid', 'debt.balance', 'property.tax_value', 'childcare.costs']) {
      expect(order(solothurnLineOf(key)!), key).toBeDefined();
    }
    expect(solothurnLineOf('unknown.key')).toBeUndefined();
    expect(filing.words.guide).toMatch(/eTax Solothurn/);
    expect(filing.words.guide).toMatch(/never give a line number/);
  });
});

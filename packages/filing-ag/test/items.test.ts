// The values to type on the Aargau return, from Aargau's engine, laid out by the shared copy panel:
// every value finds its line, in the one column, and the canton's filing side answers the generic
// views. Synthetic households only.
import { buildCopyPanel } from '@taxpresso/filing-ge';
import { BUSINESS_OUTSIDE, type HouseholdInput } from '@taxpresso/rules-ch';
import { rules, type AargauCantonal } from '@taxpresso/rules-ag';
import { describe, expect, it } from 'vitest';
import {
  AG_COPY_LABELS,
  aargauFormItems,
  aargauLineOf,
  filing,
  FORM_AG_2026,
} from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/** The Keller family of Baden: two salaries, two children, a crèche, savings, Roman Catholic. */
const KELLER: HouseholdInput<AargauCantonal> = {
  taxYear: 2026,
  commune: 'Baden',
  civilStatus: 'married',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: chf(95_000), socialContributions: chf(6_080), pensionFund: chf(5_200) },
      ],
      pillar3a: chf(7_258),
      commuteCost: chf(1_200),
      commuteMode: { by: 'public_transport' },
      mealDays: 200,
    },
    {
      id: 'p2',
      employments: [
        { gross: chf(42_000), socialContributions: chf(2_690), pensionFund: chf(1_500) },
      ],
      commuteMode: { by: 'bike' },
    },
  ],
  children: [{ custody: 'full' }, { custody: 'full' }],
  household: { healthPremiums: chf(11_400), childcare: chf(8_000), donations: chf(600) },
  movable: [{ owner: 'p1', value: chf(240_000), income: chf(120) }],
  cantonal: {
    church: { p1: 'catholic', p2: 'catholic', parish: 'Baden' },
    childBands: ['under14', 'under18'],
  },
};

function panel(input: HouseholdInput<AargauCantonal>) {
  const result = rules.computeReturn(input);
  const items = aargauFormItems(result);
  const built = buildCopyPanel({ form: FORM_AG_2026, items, lang: 'en', labels: AG_COPY_LABELS });
  const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
  const row = (page: string, code: string) =>
    rows.filter((r) => r.id.startsWith(`${page}|${code}|`));
  return { result, items, built, rows, row };
}

describe('the values to type on the Aargau return', () => {
  it('places every value the engine gives, in the guide’s order, whole francs', () => {
    const { result, built, rows, row } = panel(KELLER);
    expect(result.icc).not.toBeNull();
    expect(built.unplaced).toEqual([]);
    expect(built.provisional).toBe(true);
    expect(built.note).toMatch(/Check each code against your form or eTAX AARGAU/);
    expect(built.sections.map((s) => s.page)).toEqual(['EK', 'AB', 'SO', 'VM']);
    // Each spouse's salary on their own line, the copy in whole francs without separators.
    expect(row('EK', '1.1').map((r) => [r.person, r.copy])).toEqual([
      ['A', '83720'],
      ['B', '37810'],
    ]);
    // The flat insurance deduction (married, 2026) and the household's childcare (one child under
    // 14: that child's).
    expect(row('AB', '14')[0]?.copy).toBe('7600');
    expect(row('AB', '15.0')[0]?.copy).toBe('8000');
    expect(row('SO', '19.1')[0]?.copy).toBe(String(9_300 + 10_300));
    expect(row('SO', '25')[0]?.copy).toBe(String(result.icc!.taxableIncome.amount / 100));
    // Wealth: the securities' value, the tax-free amounts, the taxable wealth.
    expect(row('VM', '20.1')[0]?.copy).toBe('240000');
    expect(row('VM', '37')[0]?.copy).toBe(String(result.icc!.wealth.taxableWealth.amount / 100));
    // No federal column: nothing federal to type.
    expect(rows.every((r) => r.columns.every((c) => c.id === 'amount' || c.id === 'wealth'))).toBe(
      true,
    );
  });

  it('gives nothing to type when the cantonal tax is not computed (fail closed)', () => {
    const [first, ...others] = KELLER.people;
    const stopped = rules.computeReturn({
      ...KELLER,
      people: [{ ...first!, business: { refused: [BUSINESS_OUTSIDE.farm!] } }, ...others],
    });
    expect(stopped.icc).toBeNull();
    expect(aargauFormItems(stopped)).toEqual([]);
    // Spouses of two churches: only the church tax is left out, so the lines are there.
    const mixed = rules.computeReturn({
      ...KELLER,
      cantonal: { ...KELLER.cantonal, church: { p1: 'catholic', p2: 'reformed' } },
    });
    expect(mixed.floor).toHaveLength(1);
    expect(aargauFormItems(mixed).length).toBeGreaterThan(0);
  });

  it('the home its owners live in: its rental value, its upkeep and its Steuerwert', () => {
    // Built in 1990: 20 % of 18,000 is 3,600, above the 2,000 of invoices.
    const { built, row } = panel({
      ...KELLER,
      household: { ...KELLER.household, debts: chf(400_000), debtInterest: chf(6_000) },
      home: {
        kind: 'house',
        owner: 'household',
        built: 1990,
        rentalValue: chf(18_000),
        taxValue: chf(650_000),
        upkeep: chf(2_000),
      },
    });
    expect(built.unplaced).toEqual([]);
    expect(row('EK', '6.1')[0]?.copy).toBe('18000');
    expect(row('EK', '6.5')[0]?.copy).toBe('3600');
    expect(row('EK', '6.2')).toHaveLength(0);
    // Before or after the upkeep: the guide doesn't say, so the total isn't given.
    expect(row('EK', 'einkuenfte')).toHaveLength(0);
    expect(row('AB', '11')[0]?.copy).toBe('6000');
    expect(row('VM', '21')[0]?.copy).toBe('650000');
    expect(row('VM', '34')[0]?.copy).toBe('400000');
    expect(
      ['property.rental_value', 'property.upkeep', 'property.tax_value'].map(aargauLineOf),
    ).toEqual(['6.1', '6.5', '21']);
  });

  it('leaves the wealth page out when there is no wealth', () => {
    const { built } = panel({ ...KELLER, movable: [] });
    expect(built.sections.map((s) => s.page)).toEqual(['EK', 'AB', 'SO']);
  });

  it('answers the generic views: lines, order, note, words', () => {
    expect(filing.canton).toBe('AG');
    expect(filing.checksPdf).toBe(false);
    expect(filing.formNote(2025)?.en).toMatch(/101\.01/);
    expect(filing.formNote(2026)?.en).toMatch(/101\.01/);
    const order = filing.formOrder(2026);
    expect(order('1.1')! < order('10.1')!).toBe(true);
    expect(order('10.1')! < order('19.1')!).toBe(true);
    expect(order('19.1')! < order('20.1')!).toBe(true);
    expect(order('99')).toBeUndefined();
    expect(filing.salaryLine('p2')).toBe('1.1');
    expect(aargauLineOf('pillar3a.paid')).toBe('13.2');
    expect(aargauLineOf('debt.balance')).toBe('34');
    expect(aargauLineOf('unknown.key')).toBeUndefined();
    expect(filing.words.guide).toMatch(/eTAX AARGAU/);
    expect(filing.words.guide).toMatch(/check each against the form or eTAX AARGAU/);
    expect(filing.words.example).toBe('AB');
  });
});

describe('a business (2.1, 2.3, 15.6, 22.2 and 34)', () => {
  const show = (business: object) => {
    const { result, built, rows } = panel({
      ...KELLER,
      household: { ...KELLER.household, debts: chf(40_000) },
      people: [
        KELLER.people[0]!,
        { id: 'p2', business: { turnover: chf(90_000), costsOther: chf(31_000), ...business } },
      ],
    });
    expect(result.unsupported).toEqual([]);
    expect(built.unplaced).toEqual([]);
    return (code: string, person = 'household') =>
      rows.find((x) => x.id.split('|')[1] === code && x.person === person)?.copy;
  };

  it('puts the result, the losses, the allowances and the wealth on their lines', () => {
    const at = show({
      avsYear: chf(5_000),
      familyAllowances: chf(2_760),
      currentAssets: chf(12_000),
      liabilities: chf(20_000),
      priorLosses: { cantonal: chf(6_000), federal: chf(4_000) },
    });
    expect(at('2.1', 'B')).toBe('54000');
    expect(at('2.3', 'B')).toBe('2760');
    expect(at('15.6')).toBe('6000');
    expect(at('22.2')).toBe('12000');
    // The total of all debts, the private 40,000 with them.
    expect(at('34')).toBe('60000');
  });

  it('keeps the minus sign of a loss and names the lines of its documents', () => {
    expect(show({ turnover: chf(20_000) })('2.1', 'B')).toBe('-11000');
    expect(aargauLineOf('avs.contributions_year')).toBe('2.1');
    expect(aargauLineOf('avs.family_allowances')).toBe('2.3');
  });
});

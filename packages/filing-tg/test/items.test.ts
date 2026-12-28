// The values to type on the Thurgau return, from Thurgau's engine, laid out by the shared copy panel:
// every value finds its line, each person's own, and the sums agree. Invented households only.
import { buildCopyPanel, type CopyRow } from '@taxpresso/filing-ge';
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { rules, type ThurgauCantonal } from '@taxpresso/rules-tg';
import { describe, expect, it } from 'vitest';
import { FORM_TG_2026, TG_COPY_LABELS, thurgauFormItems } from '../src/index.js';

const chf = (francs: number) => ({ value: francs * 100 });

/** The Keller family of Frauenfeld: two salaries, two children, a crèche, savings, a loan. */
const KELLER: HouseholdInput<ThurgauCantonal> = {
  taxYear: 2026,
  commune: 4566,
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
  movable: [{ owner: 'p1', value: chf(400_000), income: chf(1_200) }],
  cantonal: { children: [{ band: 'under16' }, { band: 'minor_training' }] },
};

function panel(input: HouseholdInput<ThurgauCantonal>) {
  const result = rules.computeReturn(input);
  const items = thurgauFormItems(result);
  const built = buildCopyPanel({ form: FORM_TG_2026, items, lang: 'en', labels: TG_COPY_LABELS });
  const rows = built.sections.flatMap((s) => s.groups.flatMap((g) => g.rows));
  const row = (code: string): CopyRow | undefined => rows.find((r) => r.key === code);
  const copy = (code: string) => Number(row(code)?.copy ?? 0);
  return { result, items, built, rows, row, copy };
}

describe('the values to type on the Thurgau return', () => {
  it('places every value the engine gives, each person on their own line', () => {
    const { result, built, row, copy } = panel(KELLER);
    expect(result.unsupported).toEqual([]);
    expect(result.icc && result.ifd).toBeTruthy();
    expect(built.unplaced).toEqual([]);
    expect(built.provisional).toBe(true);
    // Net salaries: 95,000 - 6,080 - 5,200 and 42,000 - 2,690 - 1,500.
    expect(copy('lohn-p1')).toBe(83_720);
    expect(copy('lohn-p2')).toBe(37_810);
    expect(row('lohn-p1')).toMatchObject({ person: 'A', role: 'input' });
    expect(row('lohn-p1')?.code).toBeUndefined();
    // Deductions as positive amounts.
    expect(copy('saeule3a-p1')).toBe(7_258);
    expect(copy('saeule3a-p2')).toBe(2_000);
    expect(copy('schuldzinsen')).toBe(1_200);
    expect(copy('fahrkosten-p1')).toBe(900);
    // The wealth, its debts and what is free of it.
    expect(copy('v-wertschriften')).toBe(400_000);
    expect(copy('privatschulden')).toBe(40_000);
    expect(copy('reinvermoegen')).toBe(360_000);
    expect(copy('steuerbares-vermoegen')).toBe(result.icc!.wealth.taxableWealth.amount / 100);
    expect(copy('steuerbares-einkommen')).toBe(result.icc!.taxableIncome.amount / 100);
    // The return has no federal part: no line of the federal tax alone.
    expect(built.sections.map((s) => s.page)).toEqual(['E', 'A', 'V']);
  });

  it('adds up: income less deductions, less illness costs and donations, less the social ones', () => {
    const { items } = panel(KELLER);
    const v = (code: string) => items.find((i) => i.code === code)?.amount ?? 0;
    const sum = (page: string, section: string) =>
      FORM_TG_2026.rubrics
        .filter((r) => r.page === page && r.section === section && r.role === 'input')
        .reduce((s, r) => s + v(r.key), 0);
    const income = ['erwerb', 'vorsorge', 'ertrag', 'uebrige'].reduce((s, x) => s + sum('E', x), 0);
    expect(v('total-einkuenfte')).toBe(income);
    expect(v('total-abzuege')).toBe(sum('A', 'beruf') + sum('A', 'allgemein'));
    expect(v('nettoeinkommen')).toBe(v('total-einkuenfte') - v('total-abzuege'));
    expect(v('reineinkommen')).toBe(v('nettoeinkommen') - sum('A', 'netto'));
    const taxed = v('reineinkommen') - sum('A', 'sozial');
    expect(Math.abs(taxed - v('steuerbares-einkommen'))).toBeLessThan(100_00);
    expect(v('reinvermoegen')).toBe(v('total-vermoegen') - v('privatschulden'));
  });

  it('has no line for a second person when someone is alone, and no wealth when there is none', () => {
    const { built, rows } = panel({
      ...KELLER,
      civilStatus: 'single',
      people: [KELLER.people[0]!],
      children: [],
      movable: [],
      household: {},
      cantonal: {},
    });
    expect(built.unplaced).toEqual([]);
    expect(rows.filter((r) => r.person === 'B')).toEqual([]);
    expect(built.sections.map((s) => s.page)).toEqual(['E', 'A']);
  });

  it('gives nothing to type when the lines can’t be computed', () => {
    const r = rules.computeReturn({
      ...KELLER,
      children: [{ custody: 'shared' }],
      cantonal: { children: [{ band: 'adult_26' }] },
    });
    expect(r.icc).toBeNull();
    expect(thurgauFormItems(r)).toEqual([]);
  });
});

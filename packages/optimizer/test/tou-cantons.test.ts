// The ordinary assessment after tax at source in a canton other than Geneva: the shared comparison
// on a made-up law and a made-up tax (10 % of the net, so that the sums can be read). The real
// cantons are in extension/test/source-tax-cantons.test.ts. Synthetic people only.
import { describe, expect, it } from 'vitest';
import type { SourceTaxLaw } from '@taxpresso/rules-ch';
import { type CantonPlan, type HouseholdInput, type TouInput, touPlan } from '../src/index.js';

const CHF = (n: number) => n * 100;
const words = { en: 'x', fr: 'x', de: 'x', it: 'x' };
const facts = new Proxy({}, { get: (_, k) => `made-up ${String(k)}` }) as SourceTaxLaw['facts'];

const law: SourceTaxLaw = {
  canton: 'ZH',
  taxYear: 2026,
  model: { value: 'month', source: 'made-up' },
  tariffFile: 'made-up',
  church: { kind: 'none', source: 'made-up' },
  names: { tax: 'Quellensteuer', assessment: 'Veranlagung', short: 'NOV' },
  gross: { value: CHF(120_000), source: 'made-up gross' },
  otherIncome: { kind: 'at_least', centimes: CHF(3_000), source: 'made-up income' },
  wealth: { kind: 'at_least', centimes: CHF(80_000), source: 'made-up wealth' },
  request: { how: words, url: 'https://www.zh.ch/', label: words, source: 'made-up' },
  compulsory: { how: words, source: 'made-up' },
  notes: [],
  facts,
};

/** 10 % of salary and benefits, less the deductions. */
const plan: CantonPlan = {
  computeReturn: (h) => {
    const sum = h.people.reduce(
      (n, p) =>
        n +
        (p.employments?.reduce((m, e) => m + e.gross.value, 0) ?? 0) +
        (p.replacementIncome?.value ?? 0) -
        (p.pillar3a?.value ?? 0) -
        (p.pensionBuyIn?.value ?? 0),
      0,
    );
    return { made: Math.round(sum / 10) } as never;
  },
  incomeTax: (r) => {
    const n = (r as unknown as { made: number }).made;
    return { cantonalCentimes: n, federalCentimes: 0, totalCentimes: n };
  },
  defaultCommune: 261,
  sources: () => ['made-up tariff'],
  assumptions: { preview: 'zh_preview', communeDefault: 'zh_commune_default' },
  catchUp: { field: 'pillar3a' },
};

const household: HouseholdInput = {
  canton: 'ZH',
  other: { plan },
  couple: false,
  children: 0,
  people: [{ person: 'p1', hasPensionFund: true, paidCentimes: 0, netCentimes: CHF(70_000) }],
};
const input = (over: Partial<TouInput> = {}): TouInput => ({
  taxYear: 2026,
  today: '2026-11-16',
  household,
  people: [
    {
      person: 'p1',
      taxedAtSource: true,
      tou: 'no',
      grossCentimes: CHF(80_000),
      working: true,
      withheld: { centimes: CHF(8_000), from: 'tariff', tariff: 'A0N' },
    },
  ],
  otherIncome: false,
  taxableWealth: false,
  deductions: [{ person: 'p1', kind: 'pillar3a', centimes: CHF(5_000) }],
  ...over,
});

describe('the comparison on a canton’s law', () => {
  it('compares the tax withheld with the canton’s ordinary tax, and cites the canton', () => {
    const r = touPlan(input(), law);
    expect(r.mode).toBe('choice');
    expect(r.ordinary?.totalCentimes).toBe(CHF(6_500));
    expect(r.differenceCentimes).toBe(CHF(1_500));
    expect(r.deadline).toBe('2027-03-31');
    expect(r.reasons.map((x) => [x.id, x.status, x.source])).toEqual([
      ['gross', 'no', 'made-up gross'],
      ['other_income', 'no', 'made-up income'],
      ['taxable_wealth', 'no', 'made-up wealth'],
      ['previous_tou', 'no', 'made-up previousTou'],
    ]);
    expect(r.facts.irrevocable).toBe('made-up irrevocable');
    expect(r.sources).toContain('made-up tariff');
    expect(JSON.stringify(r)).not.toContain('ge-');
    expect(r.thresholds).toEqual({ grossCentimes: CHF(120_000) });
    expect(r.assumptions).toEqual(
      expect.arrayContaining(['income_tax_only', 'withheld_from_tariff', 'same_pay_each_month']),
    );
  });

  it('says nothing about months where the canton takes the rate of the year', () => {
    const year = { ...law, model: { value: 'year', source: 'made-up' } } as const;
    expect(touPlan(input(), year).assumptions).not.toContain('same_pay_each_month');
  });

  it('is compulsory from the gross limit, per spouse, and from the canton’s other cases', () => {
    const p = input().people[0]!;
    expect(touPlan(input({ people: [{ ...p, grossCentimes: CHF(120_000) }] }), law).mode).toBe(
      'compulsory',
    );
    expect(touPlan(input({ otherIncome: true }), law).mode).toBe('compulsory');
    expect(touPlan(input({ taxableWealth: true }), law).mode).toBe('compulsory');
    expect(touPlan(input({ taxableWealth: undefined }), law).mode).toBe('unknown');
    expect(touPlan(input({ people: [{ ...p, tou: 'already' }] }), law).mode).toBe('in_place');
  });

  it('leaves it to the tax office where the canton publishes no amount', () => {
    const open: SourceTaxLaw = {
      ...law,
      otherIncome: { kind: 'not_published', source: 'made-up' },
      wealth: { kind: 'not_published', source: 'made-up' },
    };
    expect(touPlan(input({ otherIncome: true }), open).mode).toBe('check');
    expect(touPlan(input({ taxableWealth: true }), open).mode).toBe('check');
    expect(touPlan(input(), open).mode).toBe('choice');
  });

  it('doesn’t take Geneva’s spouse without activity for a case of the canton', () => {
    const p = input().people[0]!;
    const couple = input({
      household: {
        ...household,
        couple: true,
        people: [...household.people, { person: 'p2', hasPensionFund: false, paidCentimes: 0 }],
      },
      people: [p, { person: 'p2', taxedAtSource: false, working: false }],
    });
    expect(touPlan(couple, law).mode).toBe('choice');
  });

  it('counts benefits an insurance pays itself in the ordinary tax', () => {
    const [p] = household.people;
    const r = touPlan(
      input({
        household: { ...household, people: [{ ...p!, replacementCentimes: CHF(10_000) }] },
      }),
      law,
    );
    expect(r.ordinary?.totalCentimes).toBe(CHF(7_500));
  });

  // The tax withheld with church tax (the letter Y) against an ordinary tax the canton's engine
  // computes without it (Basel-Stadt; a church whose rate the documents don't give): said, so that
  // "back" isn't read as more than it is.
  it('says when church tax is withheld but isn’t in the ordinary tax', () => {
    const churchPlan = (rate: number): CantonPlan => ({
      ...plan,
      computeReturn: (h) => {
        const r = plan.computeReturn(h) as unknown as { made: number };
        const paid = (h.cantonal as { church?: string } | undefined)?.church ? rate : 0;
        return { made: r.made + paid } as never;
      },
    });
    const withChurch = (rate: number, church?: string): HouseholdInput => ({
      ...household,
      other: { plan: churchPlan(rate), known: { cantonal: { ...(church ? { church } : {}) } } },
    });
    const said = (over: Partial<TouInput>) => touPlan(input(over), law).assumptions;
    const missing = 'church_tax_left_out';
    expect(said({ household: withChurch(0, 'reformed'), churchAtSource: true })).toContain(missing);
    expect(
      said({ household: withChurch(CHF(300), 'reformed'), churchAtSource: true }),
    ).not.toContain(missing);
    // The church question isn't answered: the tax withheld may include it, the ordinary tax doesn't.
    expect(said({ household: withChurch(CHF(300)), churchAtSource: true })).toContain(missing);
    expect(said({ household: withChurch(0, 'none') })).not.toContain(missing);
  });

  it('refuses a year the law isn’t for', () => {
    expect(() => touPlan(input({ taxYear: 2025 }), law)).toThrow(/No law/);
  });
});
